
import {
  createHmac,
  createHash,
  timingSafeEqual,
} from "node:crypto";

export const ADMIN_COOKIE_NAME = "petstay_admin_session";

// Session มีอายุ 8 ชั่วโมง
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

type AdminSession = {
  username: string;
  role: "ADMIN";
  exp: number;
};

// เปรียบเทียบข้อความโดยไม่เปิดเผยความยาวผ่าน timing comparison
function safeCompare(valueA: string, valueB: string): boolean {
  const hashA = createHash("sha256").update(valueA).digest();
  const hashB = createHash("sha256").update(valueB).digest();

  return timingSafeEqual(hashA, hashB);
}

// ตรวจสอบ Environment Variables
function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET is missing or too short");
  }

  return secret;
}

// ตรวจสอบ Username และ Password
export function verifyAdminCredentials(
  username: string,
  password: string,
): boolean {
  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminUsername || !adminPassword) {
    throw new Error("Admin credentials are not configured");
  }

  const isUsernameValid = safeCompare(username, adminUsername);
  const isPasswordValid = safeCompare(password, adminPassword);

  return isUsernameValid && isPasswordValid;
}

// สร้างลายเซ็น HMAC-SHA256
function signToken(payload: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
}

// สร้าง Admin Session Token
export function createAdminSessionToken(
  username: string,
): string {
  const session: AdminSession = {
    username,
    role: "ADMIN",
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE,
  };

  const payload = Buffer.from(
    JSON.stringify(session),
  ).toString("base64url");

  const signature = signToken(payload);

  return `${payload}.${signature}`;
}

// ตรวจสอบ Admin Session Token
export function verifyAdminSessionToken(
  token: string,
): AdminSession | null {
  try {
    const parts = token.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [payload, signature] = parts;

    if (!payload || !signature) {
      return null;
    }

    const expectedSignature = signToken(payload);

    if (!safeCompare(signature, expectedSignature)) {
      return null;
    }

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as AdminSession;

    if (
      typeof session.username !== "string" ||
      session.username !== process.env.ADMIN_USERNAME ||
      session.role !== "ADMIN" ||
      typeof session.exp !== "number" ||
      !Number.isFinite(session.exp) ||
      session.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}
