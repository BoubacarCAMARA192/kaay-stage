import { SignJWT, jwtVerify } from "jose";

export type SessionPayload = {
  sub: string;
  role: string;
  email: string;
  version: number;
};

const encoder = new TextEncoder();

function getSecret(): Uint8Array {
  return encoder.encode(process.env.SESSION_SECRET ?? "dev-insecure-session-secret-change-me");
}

export async function signSession(payload: SessionPayload, maxAgeSeconds: number): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSeconds}s`)
    .sign(getSecret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.sub !== "string") return null;
    return {
      sub: payload.sub,
      role: typeof payload.role === "string" ? payload.role : "STUDENT",
      email: typeof payload.email === "string" ? payload.email : "",
      version: typeof payload.version === "number" ? payload.version : 0,
    };
  } catch {
    return null;
  }
}
