"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api";

import type { RegisterResponse } from "@/types/auth";

export default function RegisterPage() {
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

            await apiFetch<RegisterResponse>("/api/auth/register", {
                method: "POST",
                body: JSON.stringify({
                    username,
                    password,
                }),
            });

            router.push("/login");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Registration failed"
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#0a1128] text-slate-100 flex items-center justify-center p-6 font-mono selection:bg-cyan-500 selection:text-black">
            <div className="w-full max-w-md bg-[#1c2541] border-4 border-[#3a476a] p-8 shadow-[8px_8px_0px_0px_#000000]">
                <div className="text-center mb-8">
                    <span className="inline-block border-2 border-cyan-400 bg-cyan-950/80 text-cyan-300 text-xs px-3 py-1 font-bold tracking-widest uppercase mb-3">
                        [ NEW_PLAYER ]
                    </span>
                    <h1 className="text-3xl font-black text-cyan-400 tracking-wider uppercase drop-shadow-[2px_2px_0px_#000]">
                        CREATE ACCOUNT
                    </h1>
                    <p className="text-xs text-slate-400 mt-2 tracking-wide">
                        Register credentials to start game
                    </p>
                </div>

                {error && (
                    <div className="mb-6 border-2 border-rose-500 bg-rose-950/80 text-rose-300 p-3 text-xs font-bold flex items-center gap-2">
                        <span>[!]</span>
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs uppercase font-bold tracking-widest text-slate-300 mb-2">
                            &gt; CHOOSE_USERNAME_
                        </label>
                        <input
                            type="text"
                            required
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Username..."
                            className="w-full border-2 border-slate-600 bg-[#0a1128] text-cyan-300 placeholder-slate-600 p-3 text-xs font-bold focus:border-cyan-400 focus:outline-none transition-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase font-bold tracking-widest text-slate-300 mb-2">
                            &gt; CHOOSE_PASSWORD_
                        </label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Password..."
                            className="w-full border-2 border-slate-600 bg-[#0a1128] text-cyan-300 placeholder-slate-600 p-3 text-xs font-bold focus:border-cyan-400 focus:outline-none transition-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-cyan-500 hover:bg-cyan-400 active:translate-x-1 active:translate-y-1 text-[#0a1128] border-2 border-cyan-300 font-black py-3 px-6 text-xs uppercase tracking-widest shadow-[4px_4px_0px_0px_#000] disabled:opacity-50 mt-2 transition-none"
                    >
                        {loading ? "REGISTERING..." : "▶ CREATE PLAYER"}
                    </button>
                </form>

                <p className="text-center text-xs text-slate-400 mt-8">
                    ALREADY REGISTERED?{" "}
                    <Link href="/login" className="text-cyan-400 font-bold underline hover:text-cyan-300">
                        [ LOGIN ]
                    </Link>
                </p>
            </div>
        </main>
    );
}