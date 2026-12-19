// =====================================================================
// BETE House Rental System — Supabase Edge Function: password-recovery
// Handles:
//   - setup-security-questions  (authenticated via user JWT)
//   - request-questions         (public, non-enumerating)
//   - verify-answers            (public, rate-limited: 5 fails / 15 min)
//   - reset-password            (public, requires valid 10-min token)
//
// Security invariants:
//   - Service-role key is read from server env only, never returned.
//   - Security answers are normalized and hashed with PBKDF2-SHA256 +
//     random per-answer salt. Hashes are never sent to the frontend.
//   - Recovery tokens are random 32-byte values; only SHA-256 hashes
//     are stored in the DB. Tokens expire in 10 minutes and are single-use.
//   - Unregistered emails return deterministic decoy questions and the
//     same error messages/status codes to prevent account enumeration.
// =====================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const REQUIRED_SETUP_QUESTIONS = 3;
const REQUIRED_CORRECT_ANSWERS = 2;
const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MINUTES = 15;
const TOKEN_EXPIRY_MINUTES = 10;
const PBKDF2_ITERATIONS = 100_000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ALLOWED_ORIGIN = Deno.env.get('ALLOWED_ORIGIN') || '*';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const GENERIC_VERIFY_ERROR =
  'Unable to verify your answers. Please check your entries and try again.';

const encoder = new TextEncoder();

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function normalizeAnswer(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function validateStrongPassword(password: unknown): { valid: boolean; error?: string } {
  if (typeof password !== 'string' || password.length === 0) {
    return { valid: false, error: 'Password is required.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: 'Password must include at least one uppercase letter.' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, error: 'Password must include at least one lowercase letter.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: 'Password must include at least one number.' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, error: 'Password must include at least one special character.' };
  }
  return { valid: true };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) return new Uint8Array();
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

async function hashAnswer(normalizedAnswer: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(normalizedAnswer),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyAnswerHash(normalizedAnswer: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2-sha256') {
    return false;
  }
  const iterations = Number(parts[1]);
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  if (!Number.isFinite(iterations) || iterations < 10_000 || salt.length === 0 || expected.length === 0) {
    return false;
  }

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(normalizedAnswer),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    expected.length * 8
  );
  return timingSafeEqual(new Uint8Array(bits), expected);
}

function generateRecoveryToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return bytesToHex(bytes);
}

interface QuestionItem {
  id: string;
  label_en: string;
  label_am: string;
}

async function pickDecoyQuestions(
  catalog: QuestionItem[],
  emailHash: string,
  secret: string
): Promise<QuestionItem[]> {
  if (catalog.length <= REQUIRED_SETUP_QUESTIONS) {
    return catalog;
  }
  const sorted = [...catalog].sort((a, b) => a.id.localeCompare(b.id));
  const seedHex = await sha256Hex(`${secret}:${emailHash}`);
  const picked: QuestionItem[] = [];
  const usedIndices = new Set<number>();

  for (let i = 0; picked.length < REQUIRED_SETUP_QUESTIONS && i < 16; i++) {
    const chunk = parseInt(seedHex.slice((i * 4) % (seedHex.length - 4), ((i * 4) % (seedHex.length - 4)) + 4), 16);
    const idx = chunk % sorted.length;
    if (!usedIndices.has(idx)) {
      usedIndices.add(idx);
      picked.push(sorted[idx]);
    }
  }
  for (let i = 0; picked.length < REQUIRED_SETUP_QUESTIONS && i < sorted.length; i++) {
    if (!usedIndices.has(i)) {
      usedIndices.add(i);
      picked.push(sorted[i]);
    }
  }
  return picked;
}

async function countRecentFailures(
  supabaseAdmin: ReturnType<typeof createClient>,
  emailHash: string
): Promise<number> {
  const windowStart = new Date(Date.now() - ATTEMPT_WINDOW_MINUTES * 60 * 1000).toISOString();
  const { count, error } = await supabaseAdmin
    .from('password_recovery_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('email_hash', emailHash)
    .eq('succeeded', false)
    .gte('attempted_at', windowStart);

  if (error) {
    console.error('Failed to count recovery attempts:', error.message);
    return MAX_FAILED_ATTEMPTS; // Fail closed
  }
  return count ?? 0;
}

async function recordAttempt(
  supabaseAdmin: ReturnType<typeof createClient>,
  emailHash: string,
  succeeded: boolean
): Promise<void> {
  const { error } = await supabaseAdmin.from('password_recovery_attempts').insert({
    email_hash: emailHash,
    succeeded,
  });
  if (error) {
    console.error('Failed to record recovery attempt:', error.message);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const decoySecret = Deno.env.get('RECOVERY_DECOY_SECRET') || serviceRoleKey || 'bete-decoy';

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: 'Server configuration error.' }, 500);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const action = typeof payload.action === 'string' ? payload.action : '';

  try {
    // -----------------------------------------------------------------
    // 1. Setup security questions (authenticated user only)
    // -----------------------------------------------------------------
    if (action === 'setup-security-questions') {
      const authHeader = req.headers.get('Authorization') || '';
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (!token) {
        return jsonResponse({ ok: false, error: 'Authentication required.' }, 401);
      }

      const {
        data: { user },
        error: userError,
      } = await supabaseAdmin.auth.getUser(token);

      if (userError || !user) {
        return jsonResponse({ ok: false, error: 'Invalid or expired session.' }, 401);
      }

      const rawItems = payload.items;
      if (!Array.isArray(rawItems) || rawItems.length !== REQUIRED_SETUP_QUESTIONS) {
        return jsonResponse(
          { ok: false, error: `Please select and answer exactly ${REQUIRED_SETUP_QUESTIONS} security questions.` },
          400
        );
      }

      const { data: catalog, error: catalogError } = await supabaseAdmin
        .from('security_question_catalog')
        .select('id')
        .eq('is_active', true);

      if (catalogError || !catalog) {
        return jsonResponse({ ok: false, error: 'Unable to load security questions.' }, 500);
      }

      const validIds = new Set(catalog.map((c) => c.id));
      const seenIds = new Set<string>();
      const prepared: { user_id: string; question_id: string; answer_hash: string }[] = [];

      for (const entry of rawItems) {
        if (!entry || typeof entry !== 'object') {
          return jsonResponse({ ok: false, error: 'Invalid security question entry.' }, 400);
        }
        const qId = typeof (entry as Record<string, unknown>).questionId === 'string'
          ? ((entry as Record<string, unknown>).questionId as string).trim()
          : '';
        const normalized = normalizeAnswer((entry as Record<string, unknown>).answer);

        if (!validIds.has(qId)) {
          return jsonResponse({ ok: false, error: 'Selected security question is invalid.' }, 400);
        }
        if (seenIds.has(qId)) {
          return jsonResponse({ ok: false, error: 'Please select distinct security questions.' }, 400);
        }
        if (normalized.length < 2 || normalized.length > 200) {
          return jsonResponse(
            { ok: false, error: 'Each security answer must be between 2 and 200 characters.' },
            400
          );
        }
        seenIds.add(qId);
        const answerHash = await hashAnswer(normalized);
        prepared.push({
          user_id: user.id,
          question_id: qId,
          answer_hash: answerHash,
        });
      }

      // Prevent silently overwriting already-configured questions through this signup endpoint
      const { count: existingCount, error: existingError } = await supabaseAdmin
        .from('user_security_questions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id);

      if (existingError) {
        return jsonResponse({ ok: false, error: 'Failed to check existing security questions.' }, 500);
      }
      if ((existingCount ?? 0) > 0) {
        return jsonResponse(
          { ok: false, error: 'Security questions are already configured for this account.' },
          409
        );
      }

      const { error: insertError } = await supabaseAdmin
        .from('user_security_questions')
        .insert(prepared);

      if (insertError) {
        return jsonResponse({ ok: false, error: 'Failed to store security questions.' }, 500);
      }

      return jsonResponse({ ok: true, count: prepared.length });
    }

    // -----------------------------------------------------------------
    // 2. Request configured security questions (non-enumerating)
    // -----------------------------------------------------------------
    if (action === 'request-questions') {
      const email = normalizeEmail(payload.email);
      if (!EMAIL_REGEX.test(email)) {
        return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
      }

      const emailHash = await sha256Hex(email);
      const { data: catalog, error: catalogError } = await supabaseAdmin
        .from('security_question_catalog')
        .select('id, label_en, label_am')
        .eq('is_active', true);

      if (catalogError || !catalog || catalog.length === 0) {
        return jsonResponse({ ok: false, error: 'Unable to load security questions.' }, 500);
      }

      const catalogMap = new Map<string, QuestionItem>(
        catalog.map((c) => [c.id, { id: c.id, label_en: c.label_en, label_am: c.label_am }])
      );

      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (profile?.id) {
        const { data: configured } = await supabaseAdmin
          .from('user_security_questions')
          .select('question_id')
          .eq('user_id', profile.id);

        const realQuestions = (configured || [])
          .map((row) => catalogMap.get(row.question_id))
          .filter((item): item is QuestionItem => Boolean(item));

        if (realQuestions.length >= REQUIRED_CORRECT_ANSWERS) {
          return jsonResponse({
            ok: true,
            questions: realQuestions,
            requiredCorrect: REQUIRED_CORRECT_ANSWERS,
          });
        }
      }

      // Return deterministic decoy questions so unregistered emails are indistinguishable
      const decoy = await pickDecoyQuestions(catalog, emailHash, decoySecret);
      return jsonResponse({
        ok: true,
        questions: decoy,
        requiredCorrect: REQUIRED_CORRECT_ANSWERS,
      });
    }

    // -----------------------------------------------------------------
    // 3. Verify security answers & issue 10-min backend recovery token
    // -----------------------------------------------------------------
    if (action === 'verify-answers') {
      const email = normalizeEmail(payload.email);
      if (!EMAIL_REGEX.test(email)) {
        return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
      }

      const rawAnswers = payload.answers;
      if (!Array.isArray(rawAnswers) || rawAnswers.length !== REQUIRED_CORRECT_ANSWERS) {
        return jsonResponse(
          { ok: false, error: `Please answer exactly ${REQUIRED_CORRECT_ANSWERS} security questions.` },
          400
        );
      }

      const emailHash = await sha256Hex(email);
      const recentFailures = await countRecentFailures(supabaseAdmin, emailHash);

      if (recentFailures >= MAX_FAILED_ATTEMPTS) {
        return jsonResponse(
          {
            ok: false,
            error: `Too many failed attempts. Please wait ${ATTEMPT_WINDOW_MINUTES} minutes before trying again.`,
            locked: true,
            remainingAttempts: 0,
          },
          429
        );
      }

      const submitted: { questionId: string; answer: string }[] = [];
      const seen = new Set<string>();
      for (const entry of rawAnswers) {
        if (!entry || typeof entry !== 'object') {
          return jsonResponse({ ok: false, error: 'Invalid answer format.' }, 400);
        }
        const questionId = typeof (entry as Record<string, unknown>).questionId === 'string'
          ? ((entry as Record<string, unknown>).questionId as string).trim()
          : '';
        const answer = normalizeAnswer((entry as Record<string, unknown>).answer);

        if (!questionId || !answer) {
          return jsonResponse({ ok: false, error: 'Please provide an answer for each selected question.' }, 400);
        }
        if (seen.has(questionId)) {
          return jsonResponse({ ok: false, error: 'Please select distinct security questions.' }, 400);
        }
        seen.add(questionId);
        submitted.push({ questionId, answer });
      }

      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      let userQuestions: { question_id: string; answer_hash: string }[] = [];
      if (profile?.id) {
        const { data: rows } = await supabaseAdmin
          .from('user_security_questions')
          .select('question_id, answer_hash')
          .eq('user_id', profile.id);
        userQuestions = rows || [];
      }

      if (!profile?.id || userQuestions.length < REQUIRED_CORRECT_ANSWERS) {
        // Burn comparable CPU time so response timing doesn't leak email existence
        await hashAnswer(submitted[0].answer);
        await recordAttempt(supabaseAdmin, emailHash, false);
        const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - (recentFailures + 1));
        return jsonResponse(
          { ok: false, error: GENERIC_VERIFY_ERROR, remainingAttempts: remaining },
          400
        );
      }

      const hashByQuestion = new Map<string, string>(
        userQuestions.map((row) => [row.question_id, row.answer_hash])
      );

      let correctCount = 0;
      for (const item of submitted) {
        const storedHash = hashByQuestion.get(item.questionId);
        if (!storedHash) {
          await hashAnswer(item.answer);
          continue;
        }
        const matched = await verifyAnswerHash(item.answer, storedHash);
        if (matched) {
          correctCount += 1;
        }
      }

      if (correctCount < REQUIRED_CORRECT_ANSWERS) {
        await recordAttempt(supabaseAdmin, emailHash, false);
        const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - (recentFailures + 1));
        return jsonResponse(
          {
            ok: false,
            error: remaining === 0
              ? `Too many failed attempts. Please wait ${ATTEMPT_WINDOW_MINUTES} minutes before trying again.`
              : GENERIC_VERIFY_ERROR,
            locked: remaining === 0,
            remainingAttempts: remaining,
          },
          remaining === 0 ? 429 : 400
        );
      }

      // Success: clear recent failed attempts in this window and record success
      await supabaseAdmin
        .from('password_recovery_attempts')
        .delete()
        .eq('email_hash', emailHash)
        .eq('succeeded', false);
      await recordAttempt(supabaseAdmin, emailHash, true);

      // Invalidate any older unused recovery tokens for this user
      await supabaseAdmin
        .from('password_recovery_tokens')
        .update({ used_at: new Date().toISOString() })
        .eq('user_id', profile.id)
        .is('used_at', null);

      const recoveryToken = generateRecoveryToken();
      const tokenHash = await sha256Hex(recoveryToken);
      const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_MINUTES * 60 * 1000).toISOString();

      const { error: tokenInsertError } = await supabaseAdmin
        .from('password_recovery_tokens')
        .insert({
          user_id: profile.id,
          email_hash: emailHash,
          token_hash: tokenHash,
          expires_at: expiresAt,
        });

      if (tokenInsertError) {
        return jsonResponse({ ok: false, error: 'Unable to issue recovery authorization.' }, 500);
      }

      return jsonResponse({
        ok: true,
        recoveryToken,
        expiresAt,
      });
    }

    // -----------------------------------------------------------------
    // 4. Reset password with valid, short-lived, single-use token
    // -----------------------------------------------------------------
    if (action === 'reset-password') {
      const email = normalizeEmail(payload.email);
      const recoveryToken = typeof payload.recoveryToken === 'string'
        ? payload.recoveryToken.trim()
        : '';
      const newPassword = payload.newPassword;

      if (!EMAIL_REGEX.test(email) || !recoveryToken) {
        return jsonResponse(
          { ok: false, error: 'Recovery authorization is invalid or has expired.' },
          400
        );
      }

      const pwdCheck = validateStrongPassword(newPassword);
      if (!pwdCheck.valid) {
        return jsonResponse({ ok: false, error: pwdCheck.error }, 400);
      }

      const emailHash = await sha256Hex(email);
      const tokenHash = await sha256Hex(recoveryToken);
      const nowIso = new Date().toISOString();

      const { data: tokenRow, error: tokenLookupError } = await supabaseAdmin
        .from('password_recovery_tokens')
        .select('id, user_id, expires_at, used_at')
        .eq('token_hash', tokenHash)
        .eq('email_hash', emailHash)
        .is('used_at', null)
        .gt('expires_at', nowIso)
        .maybeSingle();

      if (tokenLookupError || !tokenRow) {
        return jsonResponse(
          {
            ok: false,
            error: 'Recovery authorization is invalid or has expired. Please verify your security questions again.',
          },
          400
        );
      }

      // Atomically consume the token before changing the password (prevents replay)
      const { data: consumed, error: consumeError } = await supabaseAdmin
        .from('password_recovery_tokens')
        .update({ used_at: nowIso })
        .eq('id', tokenRow.id)
        .is('used_at', null)
        .select('id')
        .maybeSingle();

      if (consumeError || !consumed) {
        return jsonResponse(
          { ok: false, error: 'Recovery authorization has already been used.' },
          400
        );
      }

      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
        tokenRow.user_id,
        { password: newPassword as string }
      );

      if (updateError) {
        return jsonResponse(
          { ok: false, error: updateError.message || 'Unable to update password.' },
          400
        );
      }

      return jsonResponse({ ok: true, message: 'Password updated successfully.' });
    }

    return jsonResponse({ ok: false, error: 'Unknown action.' }, 400);
  } catch (err) {
    console.error('password-recovery edge function error:', err);
    return jsonResponse({ ok: false, error: 'Unexpected server error.' }, 500);
  }
});
