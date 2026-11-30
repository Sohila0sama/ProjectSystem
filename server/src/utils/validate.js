export const UNIVERSITY_EMAIL_REGEX =
  /^[a-z0-9._%+-]+@([a-z0-9-]+\.)+(edu|ac)(\.[a-z]{2})?$/i;

const PASSWORD_TESTS = [
  (p) => p.length >= 8,
  (p) => !/\s/.test(p),
  (p) => /[A-Z]/.test(p),
  (p) => /[a-z]/.test(p),
  (p) => /\d/.test(p),
  (p) => /[^A-Za-z0-9\s]/.test(p),
];

export function validateRegister({ name, email, password }) {
  const n = String(name ?? "").trim();
  if (n.length < 3 || n.length > 50) {
    return "Name must be between 3 and 50 characters.";
  }
  if (!/^[\p{L}][\p{L}\s'.-]*$/u.test(n)) {
    return "Name can only contain letters and spaces.";
  }

  const e = String(email ?? "").trim();
  if (!UNIVERSITY_EMAIL_REGEX.test(e)) {
    return "Use your university email (e.g. name@cu.edu.eg).";
  }

  const p = String(password ?? "");
  if (!PASSWORD_TESTS.every((test) => test(p))) {
    return "Password must be 8+ characters with uppercase, lowercase, number and special character.";
  }

  return "";
}