"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api";
import { saveToken } from "@/lib/auth";

export default function LoginPage() {
    const router = useRouter();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        try {
            setLoading(true);
            setError("");

            // ยิง API ผ่าน apiFetch
            const data = await apiFetch<any>("/api/auth/login", {
                method: "POST",
                body: JSON.stringify({
                    username,
                    password,
                }),
            });

            console.log("RESPONSE DATA:", data);

            // 1. ดึง Token (ครอบคลุมทุกโครงสร้าง JSON ที่ Backend อาจส่งมา)
            const token = data?.token || data?.data?.token || data?.accessToken;

            // 2. ดึง User Object
            const user = data?.user || data?.data?.user || (data?.role ? data : data?.data);

            if (!token) {
                setError("LOGIN FAILED: TOKEN NOT FOUND IN RESPONSE");
                return;
            }

            // 3. บันทึก Token ลง Auth Handler และบันทึก User ลง LocalStorage
            saveToken(token);
            if (user) {
                localStorage.setItem("user", JSON.stringify(user));
            }

            // 4. ดึง Role และแปลงเป็น Uppercase ป้องกัน Mismatch ("admin" -> "ADMIN")
            const rawRole = user?.role || data?.role || data?.data?.role;
            const userRole = rawRole ? String(rawRole).toUpperCase() : "";

            console.log("DETECTED USER ROLE:", userRole);

            // 5. สั่ง Redirect ตาม Role (พร้อม Fallback window.location ป้องกัน Next.js Router ค้าง)
            if (userRole === "ADMIN") {
                router.push("/admin");
                window.location.href = "/admin";
            } else {
                router.push("/game");
                window.location.href = "/game";
            }

        } catch (err) {
            console.error("LOGIN ERROR:", err);
            setError(
                err instanceof Error
                    ? err.message
                    : "Login failed"
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#0a1128] text-slate-100 flex items-center justify-center p-6 font-mono selection:bg-cyan-500 selection:text-black">
            <div className="w-full max-w-md bg-[#1c2541] border-4 border-[#3a476a] p-8 shadow-[8px_8px_0px_0px_#000]">
                
                {/* Header Console */}
                <div className="text-center mb-8">
                    <span className="inline-block border-2 border-cyan-400 bg-cyan-950 text-cyan-300 text-[10px] font-black px-2.5 py-1 tracking-widest uppercase mb-3">
                        [ AUTH_CONSOLE ]
                    </span>
                    <h1 className="text-3xl font-black text-cyan-400 tracking-wider uppercase drop-shadow-[2px_2px_0px_#000]">
                        SYSTEM LOGIN
                    </h1>
                    <p className="text-xs text-slate-400 mt-2">
                        Enter player credentials to proceed
                    </p>
                </div>

                {/* Error Notification */}
                {error && (
                    <div className="mb-6 border-2 border-rose-500 bg-rose-950/80 text-rose-300 p-3 text-xs font-bold flex items-start gap-2">
                        <span>[!]</span>
                        <span>{error}</span>
                    </div>
                )}

                {/* Login Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-slate-300 mb-2">
                            &gt; USERNAME_
                        </label>
                        <input
                            type="text"
                            required
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="enter username..."
                            className="w-full border-2 border-slate-600 bg-[#0a1128] text-cyan-300 placeholder-slate-600 p-3 text-sm font-bold focus:border-cyan-400 focus:outline-none transition-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-slate-300 mb-2">
                            &gt; PASSWORD_
                        </label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full border-2 border-slate-600 bg-[#0a1128] text-cyan-300 placeholder-slate-600 p-3 text-sm font-bold focus:border-cyan-400 focus:outline-none transition-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-cyan-500 hover:bg-cyan-400 active:translate-x-0.5 active:translate-y-0.5 text-[#0a1128] font-black py-3.5 px-4 border-2 border-cyan-300 text-sm uppercase tracking-widest shadow-[4px_4px_0px_0px_#000] disabled:opacity-50 transition-none"
                    >
                        {loading ? "AUTHENTICATING..." : "▶ PRESS START"}
                    </button>
                </form>

                {/* Navigation Link */}
                <div className="mt-8 text-center pt-4 border-t-2 border-slate-700/60">
                    <p className="text-xs text-slate-400">
                        NO ACCOUNT?{" "}
                        <Link
                            href="/register"
                            className="text-cyan-400 hover:text-cyan-300 font-bold underline ml-1"
                        >
                            [_REGISTER_]
                        </Link>
                    </p>
                </div>

            </div>
        </main>
    );
}