const TOKEN_KEY = "token";

/**
 * บันทึก JWT Token ลงใน localStorage และ Cookie
 */
export function saveToken(token: string): void {
  if (typeof window !== "undefined") {
    // 1. เซฟลง localStorage ตามปกติ
    localStorage.setItem(TOKEN_KEY, token);
    
    // 2. เซฟลง Cookie เพื่อให้ middleware.ts อ่านค่าได้ (หมดอายุใน 1 วัน)
    document.cookie = `token=${token}; path=/; max-age=86400; SameSite=Lax`;
  }
}

/**
 * ดึง JWT Token จาก localStorage
 */
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * ลบ Token ออกจาก localStorage และ Cookie ( Logout )
 */
export function logout(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
    
    // ลบ Cookie ออกโดยการสั่งให้อยู่ในอดีต
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  }
}

// Alias สำหรับรองรับการเรียกใช้ชื่อ removeToken
export const removeToken = logout;