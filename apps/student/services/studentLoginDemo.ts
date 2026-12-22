// Local prototype only. No connection to school accounts or production authentication.
export const demoStudentId = '476536743';
const initialPassword = '123456';
export const studentLoginKey = 'ai-companion:student-login-demo:v1';
export const studentThemes = ['嫦娥版本', '小晤版本'] as const;
export type StudentTheme = typeof studentThemes[number];
export type StudentIdentity = 'boy' | 'girl';
export interface StudentProfile {
  identity: StudentIdentity;
  nickname: string;
  theme: StudentTheme;
}
interface DemoRecord {
  salt: string;
  verifier: string;
  profile?: StudentProfile;
  calibrated?: boolean;
}

function readRecord(): DemoRecord | null {
  const stored = localStorage.getItem(studentLoginKey);
  return stored ? JSON.parse(stored) : null;
}

async function verifier(password: string, salt: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: encoder.encode(salt), iterations: 600000, hash: 'SHA-256',
  }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export async function loginStudent(id: string, password: string) {
  if (id !== demoStudentId) return null;
  const record = readRecord();
  if (!record) return password === initialPassword ? { first: true as const } : null;
  if (record.verifier !== await verifier(password, record.salt)) return null;
  return { first: false as const, profile: record.profile, calibrated: record.calibrated };
}

export async function setInitialPassword(password: string) {
  const salt = crypto.randomUUID();
  const hash = await verifier(password, salt);
  if (readRecord()) return false;
  localStorage.setItem(studentLoginKey, JSON.stringify({ salt, verifier: hash }));
  return true;
}

export function updateLoginRecord(fields: Pick<DemoRecord, 'profile' | 'calibrated'>) {
  const record = readRecord();
  if (!record) throw new Error('Demo session expired');
  localStorage.setItem(studentLoginKey, JSON.stringify({ ...record, ...fields }));
}
