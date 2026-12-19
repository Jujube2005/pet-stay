export type AccountType = "customer" | "owner";

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(value: string) {
  const username = value.trim().toLowerCase();
  return USERNAME_PATTERN.test(username) ? username : null;
}

export function normalizeProfileEmail(value: string) {
  const email = value.trim();
  if (!email) return "";
  return EMAIL_PATTERN.test(email) ? email : null;
}

export function getAuthEmailForUsername(username: string) {
  return `${username}@users.petstay.test`;
}
