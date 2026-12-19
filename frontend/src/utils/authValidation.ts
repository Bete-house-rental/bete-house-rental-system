export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const REQUIRED_SECURITY_QUESTIONS = 3;
export const REQUIRED_RECOVERY_ANSWERS = 2;
export const RECOVERY_SECURITY_QUESTION_IDS = [
  'first_pet',
  'childhood_city',
  'first_school',
] as const;

export type PasswordStrengthLevel = 'weak' | 'medium' | 'strong';

export interface PasswordChecks {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export interface PasswordEvaluation {
  checks: PasswordChecks;
  score: number;
  level: PasswordStrengthLevel;
  isValid: boolean;
  error?: string;
}

export interface SecurityQuestionOption {
  id: string;
  label_en: string;
  label_am: string;
}

export interface SecurityQuestionDraft {
  questionId: string;
  answer: string;
  confirmAnswer: string;
}

// Matches backend/supabase/migrations/security_questions.sql catalog IDs
export const PREDEFINED_SECURITY_QUESTIONS: SecurityQuestionOption[] = [
  {
    id: 'first_pet',
    label_en: 'What was the name of your first pet?',
    label_am: 'የመጀመሪያ የቤት እንስሳዎ ስም ማን ነበር?',
  },
  {
    id: 'childhood_city',
    label_en: 'In which city or town did you grow up?',
    label_am: 'ያደጉበት ከተማ የትኛው ነው?',
  },
  {
    id: 'first_school',
    label_en: 'What was the name of your elementary school?',
    label_am: 'የአንደኛ ደረጃ ትምህርት ቤትዎ ስም ማን ነበር?',
  },
  {
    id: 'favorite_teacher',
    label_en: 'What was the name of your favorite teacher?',
    label_am: 'የሚወዱት መምህር ስም ማን ነበር?',
  },
  {
    id: 'mother_maiden',
    label_en: "What is your mother's maiden name (or grandfather's name)?",
    label_am: 'የእናትዎ አባት ስም ማን ነው?',
  },
  {
    id: 'childhood_street',
    label_en: 'What street or neighborhood did you live on as a child?',
    label_am: 'በልጅነትዎ የኖሩበት ሰፈር ወይም መንገድ ማን ነበር?',
  },
  {
    id: 'first_job',
    label_en: 'What was your first job or workplace?',
    label_am: 'የመጀመሪያ ስራዎ ወይም የስራ ቦታዎ ምን ነበር?',
  },
  {
    id: 'favorite_book',
    label_en: 'What is the title of your favorite book or film?',
    label_am: 'የሚወዱት መጽሐፍ ወይም ፊልም ርዕስ ምንድን ነው?',
  },
];

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateEmail(raw: string): { valid: boolean; email: string; error?: string } {
  const email = normalizeEmail(raw);
  if (!email) {
    return { valid: false, email, error: 'Email address is required.' };
  }
  if (!EMAIL_REGEX.test(email)) {
    return { valid: false, email, error: 'Please enter a valid email address.' };
  }
  return { valid: true, email };
}

export function evaluatePassword(password: string): PasswordEvaluation {
  const checks: PasswordChecks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const metCount = Object.values(checks).filter(Boolean).length;
  const isValid = metCount === 5;

  let level: PasswordStrengthLevel = 'weak';
  if (isValid && password.length >= 10) {
    level = 'strong';
  } else if (isValid || (checks.minLength && metCount >= 3)) {
    level = 'medium';
  }

  let error: string | undefined;
  if (!password) {
    error = 'Password is required.';
  } else if (!checks.minLength) {
    error = 'Password must be at least 8 characters long.';
  } else if (!checks.hasUppercase) {
    error = 'Password must include at least one uppercase letter.';
  } else if (!checks.hasLowercase) {
    error = 'Password must include at least one lowercase letter.';
  } else if (!checks.hasNumber) {
    error = 'Password must include at least one number.';
  } else if (!checks.hasSpecial) {
    error = 'Password must include at least one special character.';
  }

  return { checks, score: metCount, level, isValid, error };
}

export function normalizeSecurityAnswer(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function validateSecurityQuestionSetup(
  items: SecurityQuestionDraft[]
): { valid: boolean; error?: string; normalized: { questionId: string; answer: string }[] } {
  if (items.length !== REQUIRED_SECURITY_QUESTIONS) {
    return {
      valid: false,
      error: `Please select and answer exactly ${REQUIRED_SECURITY_QUESTIONS} security questions.`,
      normalized: [],
    };
  }

  const seen = new Set<string>();
  const normalized: { questionId: string; answer: string }[] = [];

  for (let i = 0; i < items.length; i++) {
    const entry = items[i];
    const qId = entry.questionId.trim();
    if (!qId) {
      return {
        valid: false,
        error: `Please choose security question #${i + 1}.`,
        normalized: [],
      };
    }
    if (seen.has(qId)) {
      return {
        valid: false,
        error: 'Each security question must be different. Please remove duplicates.',
        normalized: [],
      };
    }
    seen.add(qId);

    const ans = normalizeSecurityAnswer(entry.answer);
    const confirm = normalizeSecurityAnswer(entry.confirmAnswer);

    if (ans.length < 2) {
      return {
        valid: false,
        error: `Please provide an answer (at least 2 characters) for question #${i + 1}.`,
        normalized: [],
      };
    }
    if (ans !== confirm) {
      return {
        valid: false,
        error: `Answer confirmation does not match for question #${i + 1}.`,
        normalized: [],
      };
    }

    normalized.push({ questionId: qId, answer: entry.answer.trim() });
  }

  return { valid: true, normalized };
}
