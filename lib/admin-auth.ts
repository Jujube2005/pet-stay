
import {
  createHmac,
  createHash,
  timingSafeEqual,
} from "node:crypto";

export const ADMIN_COOKIE_NAME = "petstay_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

export type AdminSession = {
  username: string;
  adminId: string;
  role: "ADMIN";
  exp: number;
};

function safeCompare(valueA: string, valueB: string): boolean {
  const hashA = createHash("sha256").update(valueA).digest();
  const hashB = createHash("sha256").update(valueB).digest();

  return timingSafeEqual(hashA, hashB);
}

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET must be configured with at least 32 characters.",
    );
  }

  return secret;
}

export function verifyAdminCredentials(
  username: string,
  password: string,
): boolean {
  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminUsername || !adminPassword) {
    throw new Error("Admin credentials are not configured.");
  }

  return (
    safeCompare(username, adminUsername) &&
    safeCompare(password, adminPassword)
  );
}

function signToken(payload: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
}

export function createAdminSessionToken(
  username: string,
  adminId: string,
): string {
  const session: AdminSession = {
    username,
    adminId,
    role: "ADMIN",
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE,
  };

  const payload = Buffer.from(
    JSON.stringify(session),
  ).toString("base64url");

  return `${payload}.${signToken(payload)}`;
}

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

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (
      typeof session.username !== "string" ||
      session.username !== process.env.ADMIN_USERNAME ||
      typeof session.adminId !== "string" ||
      !uuidPattern.test(session.adminId) ||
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
