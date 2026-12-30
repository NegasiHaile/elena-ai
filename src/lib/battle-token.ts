import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type { Evaluations, Task } from "@/constants/services";

/**
 * A battle is stateless: which model sits behind slot A/B/C is sealed in an
 * AES-256-GCM token the browser cannot read or forge. The client only sees
 * anonymous outputs until it votes.
 */
export type BattlePayload = {
  id: string;
  task: Task;
  /** What the vote must include, fixed when the round started. */
  evaluations: Evaluations;
  models: string[]; // model ids (or a sample dataset's model names) in slot order (A, B, …)
  meta: Record<string, string>;
  input?: string;
  iat: number;
  demo: boolean;
};

const TTL_MS = 60 * 60 * 1000;

/** The server is missing BATTLE_SECRET: no round can start until it is set. */
export class MissingSecretError extends Error {
  constructor() {
    super("This server isn't set up yet: BATTLE_SECRET is missing. Set it in the host's environment variables and redeploy.");
  }
}
const g = globalThis as unknown as { __qbBattleKey?: Buffer };

function key() {
  if (!g.__qbBattleKey) {
    const secret = process.env.BATTLE_SECRET;
    if (!secret && process.env.NODE_ENV === "production") {
      throw new MissingSecretError();
    }
    // In development an ephemeral key is fine: open battles expire on restart.
    g.__qbBattleKey = createHash("sha256").update(secret ?? randomBytes(32)).digest();
  }
  return g.__qbBattleKey;
}

export function sealBattle(payload: BattlePayload) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function openBattle(token: string): BattlePayload | null {
  try {
    const raw = Buffer.from(token, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const json = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    const payload = JSON.parse(json) as BattlePayload;
    // No evaluations: a round started before they were added, so it has expired too.
    if (!payload.evaluations || Date.now() - payload.iat > TTL_MS) return null;
    return payload;
  } catch {
    return null;
  }
}
