import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

export class GitHubConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GitHubConfigError";
  }
}

function resolveEncryptionKeyBytes(): Buffer {
  const raw = process.env.GITHUB_TOKEN_ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new GitHubConfigError(
      "GITHUB_TOKEN_ENCRYPTION_KEY is not configured on the server."
    );
  }

  // Accept 64-char hex or base64 32-byte key directly, otherwise derive a 32-byte key via SHA-256.
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  try {
    const b64 = Buffer.from(raw, "base64");
    if (b64.length === 32) {
      return b64;
    }
  } catch {
    // Fall through to SHA-256 derivation
  }

  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export function encryptGitHubToken(plaintext: string): string {
  const key = resolveEncryptionKeyBytes();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptGitHubToken(ciphertext: string): string {
  const parts = ciphertext.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted GitHub token format.");
  }
  const key = resolveEncryptionKeyBytes();
  const iv = Buffer.from(parts[0], "base64url");
  const tag = Buffer.from(parts[1], "base64url");
  const data = Buffer.from(parts[2], "base64url");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString("utf8");
}

function resolveStateHmacSecret(): string {
  const explicit =
    process.env.GITHUB_TOKEN_ENCRYPTION_KEY?.trim() ||
    process.env.GITHUB_APP_CLIENT_SECRET?.trim() ||
    process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!explicit) {
    throw new GitHubConfigError(
      "Server GitHub OAuth secret / encryption key is not configured."
    );
  }
  return explicit;
}

export interface GitHubOAuthStatePayload {
  userId: string;
  nonce: string;
  exp: number;
}

export function signGitHubOAuthState(userId: string): {
  state: string;
  signedCookie: string;
} {
  const secret = resolveStateHmacSecret();
  const nonce = crypto.randomBytes(24).toString("base64url");
  const payload: GitHubOAuthStatePayload = {
    userId,
    nonce,
    exp: Date.now() + 10 * 60 * 1000, // 10 minutes
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return {
    state: nonce,
    signedCookie: `${encoded}.${sig}`,
  };
}

export function verifyGitHubOAuthState(params: {
  stateParam: string | null;
  signedCookie: string | undefined;
  expectedUserId: string;
}): boolean {
  const { stateParam, signedCookie, expectedUserId } = params;
  if (!stateParam || !signedCookie) return false;
  const parts = signedCookie.split(".");
  if (parts.length !== 2) return false;

  let secret: string;
  try {
    secret = resolveStateHmacSecret();
  } catch {
    return false;
  }

  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return false;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as GitHubOAuthStatePayload;
    if (
      payload.userId !== expectedUserId ||
      payload.nonce !== stateParam ||
      typeof payload.exp !== "number" ||
      Date.now() > payload.exp
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
