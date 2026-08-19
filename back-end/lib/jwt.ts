import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "cyberpunk-retro-secret-key-2026";

export interface TokenPayload {
  userId: number;
  username: string;
  role: "USER" | "ADMIN";
}

export function createToken(
  userId: number,
  username: string,
  role: "USER" | "ADMIN" = "USER"
): string {
  return jwt.sign(
    {
      userId,
      username,
      role,
    },
    SECRET,
    {
      expiresIn: "7d",
    }
  );
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, SECRET) as TokenPayload;
  } catch {
    return null;
  }
}
