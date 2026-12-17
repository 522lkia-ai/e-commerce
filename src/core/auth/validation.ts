export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 0 (empty) to 4: length, mixed case, a digit and a symbol each add one. */
export function passwordStrength(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return pw ? Math.max(1, s) : 0;
}

export const strongEnough = (pw: string) => pw.length >= 8 && passwordStrength(pw) >= 3;

export const PASSWORD_RULE = "Use 8+ characters with upper and lower case, a number and a symbol.";
