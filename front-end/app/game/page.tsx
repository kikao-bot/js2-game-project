"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api";
import { removeToken } from "@/lib/auth";

import type { User } from "@/types/auth";
import type {
  PuzzleGame,
  SubmitResult,
  ApiListResponse,
  ApiItemResponse,
  SubmitPayload,
} from "@/types/puzzle";

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}

export default function GamePage() {
  const router = useRouter();

  const [username, setUsername] = useState<string>("");
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  const [puzzles, setPuzzles] = useState<PuzzleGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [active, setActive] = useState<PuzzleGame | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);

  // 🔔 Custom Pixel Modal State (ใช้แทน alert/confirm)
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const parsed: User = JSON.parse(storedUser);
        setUsername(parsed.username || "PLAYER");
        setIsAdmin(parsed.role === "ADMIN");
      } catch {
        setUsername("PLAYER");
      }
    }

    fetchPuzzles();
  }, []);

  const fetchPuzzles = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch<ApiListResponse<PuzzleGame>>(
        "/api/game/puzzles"
      );
      const list = Array.isArray(data?.data) ? data.data : [];
      setPuzzles(list);
      if (list.length > 0) {
        setActive(list[0]);
        setSelected([]);
        setResult(null);
      } else {
        setActive(null);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Trigger เรียก Pixel Modal ยืนยันการออก
  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  // ทำงานเมื่อกดยืนยันใน Pixel Modal
  const confirmLogout = () => {
    setShowLogoutModal(false);
    removeToken();
    localStorage.removeItem("user");
    router.push("/login");
  };

  const toggleChoice = (choiceId: number) => {
    setResult(null);
    setSelected((prev) =>
      prev.includes(choiceId)
        ? prev.filter((id) => id !== choiceId)
        : [...prev, choiceId]
    );
  };

  const pickPuzzle = (puzzle: PuzzleGame) => {
    setActive(puzzle);
    setSelected([]);
    setResult(null);
  };

  const currentExists = useMemo(
    () => puzzles.some((p) => p.id === active?.id),
    [puzzles, active]
  );

  const handleSubmit = async () => {
    if (!active || selected.length === 0 || !currentExists) return;

    try {
      setSubmitting(true);
      setError("");
      const payload: SubmitPayload = { selectedChoiceIds: selected };
      const res = await apiFetch<
        ApiItemResponse<SubmitResult> | SubmitResult
      >(`/api/game/puzzles/${active.id}/submit`, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const normalized = "data" in (res as ApiItemResponse<SubmitResult>)
        ? (res as ApiItemResponse<SubmitResult>).data
        : (res as SubmitResult);

      setResult(normalized);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    const index = puzzles.findIndex((p) => p.id === active?.id);
    const next = puzzles[index + 1] || puzzles[0];
    if (next) pickPuzzle(next);
  };

  return (
    <main className="min-h-screen bg-[#0a1128] text-slate-100 p-6 font-mono selection:bg-cyan-500 selection:text-black relative">
      <div className="mx-auto max-w-4xl">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-8 border-b-4 border-[#3a476a] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-cyan-400 text-sm animate-pulse">▶</span>
              <h1 className="text-2xl font-black tracking-widest uppercase text-cyan-400 drop-shadow-[2px_2px_0px_#000]">
                PIXEL QUEST ARENA
              </h1>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              [ STAGE_MODE: MULTIPLE_CHOICE_VERIFICATION ]
            </p>
          </div>

          <nav className="flex items-center gap-3">
            {username ? (
              <>
                <div className="bg-[#1c2541] border-2 border-slate-600 px-3 py-1.5 text-xs text-cyan-300 flex items-center gap-2">
                  <span className="text-emerald-400 font-bold">●</span>
                  <span className="font-bold tracking-wider uppercase">
                    P1: {username}
                  </span>
                </div>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="px-3 py-1.5 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 transition-none shadow-[2px_2px_0px_0px_#000]"
                  >
                    [⚙ ADMIN]
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="px-3 py-1.5 text-xs font-bold text-rose-300 bg-rose-950/80 hover:bg-rose-900 border-2 border-rose-800 transition-none shadow-[2px_2px_0px_0px_#000]"
                >
                  [LOGOUT]
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="px-4 py-2 text-xs font-black bg-cyan-500 hover:bg-cyan-400 text-[#0a1128] border-2 border-cyan-300 transition-none shadow-[2px_2px_0px_0px_#000]"
              >
                ▶ LOGIN
              </button>
            )}
          </nav>
        </header>

        {error && (
          <div className="mb-6 border-2 border-rose-500 bg-rose-950/80 text-rose-300 p-3 text-xs font-bold flex items-center gap-2">
            <span>[!]</span>
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="text-xs font-bold text-cyan-400 animate-pulse">
            &gt; BOOTING_SYSTEM_DATA...
          </p>
        ) : puzzles.length === 0 ? (
          <div className="bg-[#1c2541] border-4 border-[#3a476a] p-8 text-center shadow-[6px_6px_0px_0px_#000]">
            <p className="text-base font-black text-cyan-400 uppercase">
              NO STAGES AVAILABLE
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Ask administrator to create puzzles.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Stage Selector */}
            <aside className="bg-[#1c2541] border-4 border-[#3a476a] p-4 md:col-span-1 shadow-[6px_6px_0px_0px_#000]">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-300 mb-3 pb-2 border-b-2 border-slate-700">
                STAGES_LIST
              </h2>
              <ul className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {puzzles.map((puzzle, idx) => (
                  <li key={puzzle.id}>
                    <button
                      type="button"
                      onClick={() => pickPuzzle(puzzle)}
                      className={`w-full text-left border-2 p-2.5 text-xs font-bold transition-none ${
                        active?.id === puzzle.id
                          ? "border-cyan-400 bg-cyan-950/60 text-cyan-300 shadow-[2px_2px_0px_0px_#000]"
                          : "border-slate-700 bg-[#0a1128] text-slate-400 hover:border-slate-500 hover:text-white"
                      }`}
                    >
                      <span className="mr-2 text-cyan-400">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                      {puzzle.title}
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            {/* Active Stage Screen */}
            <section className="bg-[#1c2541] border-4 border-[#3a476a] p-6 md:col-span-2 shadow-[6px_6px_0px_0px_#000]">
              {!active ? (
                <p className="text-xs text-slate-400">&gt; SELECT_A_STAGE...</p>
              ) : (
                <>
                  <h2 className="text-lg font-black text-white drop-shadow-[1px_1px_0px_#000]">
                    {active.title}
                  </h2>
                  {active.description && (
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                      {active.description}
                    </p>
                  )}
                  {active.imageUrl && (
                    <div className="mt-4 border-2 border-slate-700 bg-[#0a1128] p-2 max-h-56 flex justify-center">
                      <img
                        src={
                          active.imageUrl.startsWith("http")
                            ? active.imageUrl
                            : `http://localhost:3000${
                                active.imageUrl.startsWith("/images/")
                                  ? active.imageUrl
                                  : active.imageUrl.startsWith("/")
                                  ? `/images${active.imageUrl}`
                                  : `/images/${active.imageUrl}`
                              }`
                        }
                        alt={active.title}
                        className="object-contain max-h-48"
                      />
                    </div>
                  )}

                  <p className="mt-6 text-xs font-bold uppercase tracking-widest text-slate-400">
                    &gt; SELECT ALL CORRECT CHOICES [{selected.length} SELECTED]
                  </p>

                  {/* Choices */}
                  <div className="mt-3 space-y-3">
                    {active.choices.map((choice, idx) => {
                      const checked = selected.includes(choice.id);
                      return (
                        <button
                          type="button"
                          key={choice.id}
                          onClick={() => toggleChoice(choice.id)}
                          disabled={Boolean(result)}
                          className={`flex w-full items-center gap-3 border-2 p-3 text-left transition-none ${
                            checked
                              ? "border-cyan-400 bg-cyan-950/60 text-white shadow-[3px_3px_0px_0px_#000]"
                              : "border-slate-700 bg-[#0a1128] text-slate-300 hover:border-slate-500"
                          } ${result ? "cursor-default" : "cursor-pointer"}`}
                        >
                          <span
                            className={`w-7 h-7 shrink-0 border-2 font-black text-xs flex items-center justify-center ${
                              checked
                                ? "border-cyan-300 bg-cyan-500 text-[#0a1128]"
                                : "border-slate-600 bg-slate-800 text-slate-400"
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="text-xs font-bold">{choice.text}</span>
                          <span className="ml-auto text-xs font-bold text-cyan-400">
                            {checked ? "▣" : "□"}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Result Panel */}
                  {result && (
                    <div
                      className={`mt-6 border-4 p-4 text-center shadow-[4px_4px_0px_0px_#000] ${
                        result.isCorrect
                          ? "border-emerald-500 bg-emerald-950/80 text-emerald-300"
                          : "border-rose-500 bg-rose-950/80 text-rose-300"
                      }`}
                    >
                      <p className="text-base font-black tracking-widest uppercase">
                        {result.isCorrect ? "★ PERFECT! CLEAR! ★" : "✖ ACCESS DENIED ✖"}
                      </p>
                      <p className="mt-1 text-xs font-bold">{result.message}</p>
                      <p className="mt-2 text-[10px] opacity-80">
                        REQ_CORRECT: {result.totalCorrectRequired} · SELECTED: {result.totalSelected}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-6 flex gap-3">
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={
                        submitting ||
                        selected.length === 0 ||
                        Boolean(result)
                      }
                      className="bg-cyan-500 hover:bg-cyan-400 active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-50 text-[#0a1128] font-black px-6 py-3 border-2 border-cyan-300 text-xs uppercase tracking-widest shadow-[4px_4px_0px_0px_#000] transition-none"
                    >
                      {submitting ? "TRANSMITTING..." : "▶ SUBMIT CHOICE"}
                    </button>
                    {result && (
                      <button
                        type="button"
                        onClick={handleNext}
                        className="bg-slate-800 hover:bg-slate-700 active:translate-x-0.5 active:translate-y-0.5 text-white font-bold px-6 py-3 border-2 border-slate-600 text-xs uppercase tracking-widest shadow-[4px_4px_0px_0px_#000] transition-none"
                      >
                        NEXT STAGE ▸
                      </button>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </div>

      {/* 🎮 PIXEL DIALOG MODAL (CONFIRM LOGOUT) */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-sm bg-[#1c2541] border-4 border-rose-500 p-6 shadow-[8px_8px_0px_0px_#000] text-center animate-in fade-in zoom-in-95 duration-100">
            <span className="inline-block border-2 border-rose-400 bg-rose-950 text-rose-300 text-[10px] font-black px-2 py-0.5 tracking-widest uppercase mb-3">
              [ SYSTEM ALERT ]
            </span>
            <h3 className="text-lg font-black text-white tracking-wider uppercase mb-2">
              LOGOUT CONFIRMATION
            </h3>
            <p className="text-xs text-slate-300 mb-6 font-bold leading-relaxed">
              Are you sure you want to disconnect from session?
            </p>
            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={confirmLogout}
                className="flex-1 bg-rose-600 hover:bg-rose-500 active:translate-x-0.5 active:translate-y-0.5 text-white font-black py-2.5 px-4 border-2 border-rose-300 text-xs uppercase tracking-widest shadow-[3px_3px_0px_0px_#000] transition-none"
              >
                [YES, EXIT]
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 active:translate-x-0.5 active:translate-y-0.5 text-slate-300 font-bold py-2.5 px-4 border-2 border-slate-600 text-xs uppercase tracking-widest shadow-[3px_3px_0px_0px_#000] transition-none"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}