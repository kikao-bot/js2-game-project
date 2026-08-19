import { NextResponse } from "next/server";
import { verifyToken, TokenPayload } from "@/lib/jwt";

export interface AuthContext {
  user: TokenPayload;
}

/**
 * Extracts and verifies the bearer token from the Request headers.
 * Returns the decoded token payload or a NextResponse error.
 */
export function authenticateRequest(
  req: Request,
  requiredRole?: "ADMIN" | "USER"
): { user: TokenPayload } | { errorResponse: NextResponse } {
  const authHeader = req.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      errorResponse: NextResponse.json(
        { success: false, message: "Unauthorized: Missing or invalid authorization header" },
        { status: 401 }
      ),
    };
  }

  const token = authHeader.split(" ")[1];
  const payload = verifyToken(token);

  if (!payload) {
    return {
      errorResponse: NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or expired token" },
        { status: 401 }
      ),
    };
  }

  if (requiredRole && requiredRole === "ADMIN" && payload.role !== "ADMIN") {
    return {
      errorResponse: NextResponse.json(
        { success: false, message: "Forbidden: Admin access required" },
        { status: 403 }
      ),
    };
  }

  return { user: payload };
}
