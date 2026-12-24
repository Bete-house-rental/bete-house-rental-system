import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const encoder = new TextEncoder();
const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') || '*';
const cors = {
  'Access-Control-Allow-Origin': allowedOrigin,
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const allowedQuestions = new Set(['first_pet','childhood_city','first_school','favorite_teacher','mother_maiden','childhood_street','first_job','favorite_book']);
const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const hex = (bytes: Uint8Array) => Array.from(bytes).map((b) => b.toString(16).padStart(2,'0')).join('');
const normalizeAnswer = (value: unknown) => typeof value === 'string' ? value.trim().toLowerCase().replace(/\s+/g,' ') : '';
async function sha256(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
}
async function hashAnswer(answer: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', encoder.encode(answer), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name:'PBKDF2', salt, iterations:100000, hash:'SHA-256' }, key, 256);
  return 'pbkdf2-sha256$100000$' + hex(salt) + '$' + hex(new Uint8Array(bits));
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ ok:false, error:'Method not allowed.' },405);
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return json({ ok:false, error:'Server configuration error.' },500);
  const admin = createClient(url, serviceKey, { auth:{ persistSession:false, autoRefreshToken:false } });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok:false, error:'Invalid request.' },400); }
  try {
    if (body.action === 'catalog') {
      const { data, error } = await admin.from('security_question_catalog').select('id,label_en,label_am').eq('is_active',true).order('id');
      if (error) return json({ ok:false, error:'Unable to load security questions.' },500);
      return json({ ok:true, questions:data || [] });
    }
    if (body.action === 'stage') {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ok:false,error:'Enter a valid email address.'},400);
      if (!Array.isArray(body.items) || body.items.length !== 3) return json({ok:false,error:'Choose exactly three security questions.'},400);
      const seen = new Set<string>();
      const registrationNonce = typeof body.registrationNonce === 'string' ? body.registrationNonce : '';
      if (registrationNonce.length < 32 || registrationNonce.length > 128) return json({ok:false,error:'Invalid signup security token.'},400);
      const nonceHash = await sha256(registrationNonce);
      const emailHash = await sha256(email);
      const expiresAt = new Date(Date.now() + 7*24*60*60*1000).toISOString();
      const prepared: {email_hash:string;question_id:string;answer_hash:string;registration_nonce_hash:string;expires_at:string}[] = [];
      for (const raw of body.items) {
        if (!raw || typeof raw !== 'object') return json({ok:false,error:'Invalid security question.'},400);
        const item = raw as Record<string,unknown>;
        const id = typeof item.questionId === 'string' ? item.questionId : '';
        const answer = normalizeAnswer(item.answer);
        if (!allowedQuestions.has(id) || seen.has(id) || answer.length < 2 || answer.length > 200) return json({ok:false,error:'Use three different valid questions and answers between 2 and 200 characters.'},400);
        seen.add(id);
        prepared.push({email_hash:emailHash,question_id:id,answer_hash:await hashAnswer(answer),registration_nonce_hash:nonceHash,expires_at:expiresAt});
      }
      const { error: deleteError } = await admin.from('pending_security_question_setups').delete().eq('email_hash',emailHash);
      if (deleteError) return json({ok:false,error:'Could not stage security questions.'},500);
      const { error } = await admin.from('pending_security_question_setups').insert(prepared);
      if (error) return json({ok:false,error:'Could not stage security questions.'},500);
      return json({ok:true});
    }
    if (body.action === 'recover') {
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i,'').trim();
      if (!token) return json({ok:false,error:'Sign in before recovering security questions.'},401);
      const { data:{user}, error:userError } = await admin.auth.getUser(token);
      if (userError || !user?.email) return json({ok:false,error:'Your session is invalid or expired.'},401);
      if (user.user_metadata?.security_questions_required !== true) return json({ok:false,error:'This account does not require security-question recovery.'},403);
      if (!Array.isArray(body.items) || body.items.length !== 3) return json({ok:false,error:'Choose exactly three security questions.'},400);
      const seen = new Set<string>();
      const rows: {user_id:string;question_id:string;answer_hash:string}[] = [];
      for (const raw of body.items) {
        if (!raw || typeof raw !== 'object') return json({ok:false,error:'Invalid security question.'},400);
        const item = raw as Record<string,unknown>;
        const id = typeof item.questionId === 'string' ? item.questionId : '';
        const answer = normalizeAnswer(item.answer);
        if (!allowedQuestions.has(id) || seen.has(id) || answer.length < 2 || answer.length > 200) return json({ok:false,error:'Use three different valid questions and answers between 2 and 200 characters.'},400);
        seen.add(id);
        rows.push({user_id:user.id,question_id:id,answer_hash:await hashAnswer(answer)});
      }
      const { error: deleteError } = await admin.from('user_security_questions').delete().eq('user_id',user.id);
      if (deleteError) return json({ok:false,error:'Could not reset the incomplete security setup.'},500);
      const { error: insertError } = await admin.from('user_security_questions').insert(rows);
      if (insertError) return json({ok:false,error:'Could not save the new security questions.'},500);
      const { error: pendingDeleteError } = await admin.from('pending_security_question_setups').delete().eq('email_hash',await sha256(user.email.trim().toLowerCase()));
      if (pendingDeleteError) return json({ok:false,error:'Questions were saved, but temporary setup data could not be cleared.'},500);
      return json({ok:true});
    }
    if (body.action === 'finalize') {
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i,'').trim();
      if (!token) return json({ok:false,error:'Sign in to finish your security-question setup.'},401);
      const { data:{user}, error:userError } = await admin.auth.getUser(token);
      if (userError || !user?.email) return json({ok:false,error:'Your session is invalid or expired.'},401);
      const emailHash = await sha256(user.email.trim().toLowerCase());

      // Finalization must be idempotent. A prior successful finalize deletes
      // the temporary rows; if the metadata update is interrupted, a later
      // refresh must recognize the already-saved questions instead of treating
      // the account as expired and causing the client to discard its session.
      const { data: existing, error: existingError } = await admin
        .from('user_security_questions')
        .select('id')
        .eq('user_id',user.id)
        .limit(1);
      if (existingError) return json({ok:false,error:'Could not verify your security setup.'},500);

      if (!existing?.length) {
        const registrationNonce = typeof user.user_metadata?.security_setup_nonce === 'string' ? user.user_metadata.security_setup_nonce : '';
        const nonceHash = registrationNonce ? await sha256(registrationNonce) : '';
        const { data: pending, error: pendingError } = await admin
          .from('pending_security_question_setups')
          .select('question_id,answer_hash,registration_nonce_hash')
          .eq('email_hash',emailHash)
          .eq('registration_nonce_hash',nonceHash)
          .gt('expires_at',new Date().toISOString());
        if (pendingError) return json({ok:false,error:'Could not retrieve your pending security setup.'},500);
        if (!pending || pending.length !== 3) return json({ok:false,error:'Your security-question setup expired. Please contact support to finish account setup.'},400);

        const rows = pending.map((item) => ({user_id:user.id,question_id:item.question_id,answer_hash:item.answer_hash}));
        const { error: insertError } = await admin.from('user_security_questions').insert(rows);
        if (insertError) return json({ok:false,error:'Could not complete security-question setup.'},500);
      }

      await admin.from('pending_security_question_setups').delete().eq('email_hash',emailHash);
      return json({ok:true});
    }
    return json({ok:false,error:'Unknown action.'},400);
  } catch (error) {
    console.error('security-question setup failed:',error);
    return json({ok:false,error:'Unexpected server error.'},500);
  }
});
