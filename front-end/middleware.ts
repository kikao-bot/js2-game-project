import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  // ดึง Token จาก Cookie ที่ Browser ส่งมา
  const token = request.cookies.get("token")?.value;

  // ตรวจสอบเฉพาะ Route ที่ขึ้นต้นด้วย /admin
  if (request.nextUrl.pathname.startsWith("/admin")) {
    // ถ้าไม่มี Token ให้ Redirect ไปหน้า /login
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};