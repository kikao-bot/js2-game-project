"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { apiFetch } from "@/lib/api";
import { removeToken } from "@/lib/auth";
import LogoutModal from "@/components/LogoutModal";

import type {
  PuzzleAdmin,
  PuzzlePayload,
  ApiItemResponse,
  ApiListResponse,
  ApiMessageResponse,
} from "@/types/puzzle";

const adminPuzzleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Puzzle title is required")
    .max(200, "Title is too long"),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  imageUrl: z.string().trim().max(500).optional().or(z.literal("")),
  isActive: z.boolean(),
  choices: z
    .array(
      z.object({
        text: z
          .string()
          .trim()
          .min(1, "Choice text is required")
          .max(300, "Choice text is too long"),
        isCorrect: z.boolean(),
      })
    )
    .length(4, "A puzzle must have exactly 4 choices")
    .refine((choices) => choices.some((c) => c.isCorrect), {
      message: "Mark at least one choice as correct",
    }),
});

type AdminPuzzleFormData = z.infer<typeof adminPuzzleSchema>;

const EMPTY_FORM: AdminPuzzleFormData = {
  title: "",
  description: "",
  imageUrl: "",
  isActive: true,
  choices: [
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ],
};

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}

export default function AdminPage() {
  const router = useRouter();

  // 🔒 Security Guard State
  const [isAuthorized, setIsAuthorized] = useState(false);
  
  // 🚪 Logout Modal State
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  // 🚨 Custom Security Modal State
  const [securityViolation, setSecurityViolation] = useState<{
    type: "NO_TOKEN" | "NOT_ADMIN";
    username?: string;
  } | null>(null);

  const [puzzles, setPuzzles] = useState<PuzzleAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  // 📂 State สำหรับเก็บไฟล์รูปที่เลือกจากคอมพิวเตอร์
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AdminPuzzleFormData>({
    resolver: zodResolver(adminPuzzleSchema),
    defaultValues: EMPTY_FORM,
  });

  const currentImageUrl = watch("imageUrl");

  const { fields } = useFieldArray({
    control,
    name: "choices",
  });

  /* ---------------- 👑 Security Guard ---------------- */
  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const userRaw = typeof window !== "undefined" ? localStorage.getItem("user") : null;

    if (!token || !userRaw) {
      setSecurityViolation({ type: "NO_TOKEN" });
      return;
    }

    let isAdmin = false;
    let username = "UNKNOWN";

    try {
      const parsed = JSON.parse(userRaw);
      username = parsed?.username || "GUEST";
      const role = parsed?.role || parsed?.data?.role || parsed?.user?.role;
      if (role && String(role).toUpperCase() === "ADMIN") {
        isAdmin = true;
      }
    } catch (err) {
      console.error("JSON parse user error:", err);
    }

    if (!isAdmin) {
      setSecurityViolation({ type: "NOT_ADMIN", username });
      return;
    }

    setIsAuthorized(true);
    fetchPuzzles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- Data Fetching ---------------- */
  const fetchPuzzles = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch<ApiListResponse<PuzzleAdmin>>(
        "/api/admin/puzzles"
      );
      setPuzzles(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      setError(extractErrorMessage(err));
      setPuzzles([]);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Handlers ---------------- */
  const loadPuzzleIntoForm = (puzzle: PuzzleAdmin) => {
    setEditingId(puzzle.id);
    setError("");
    setSelectedFile(null);
    setPreviewUrl(puzzle.imageUrl ?? null);
    reset({
      title: puzzle.title,
      description: puzzle.description ?? "",
      imageUrl: puzzle.imageUrl ?? "",
      isActive: puzzle.isActive,
      choices: puzzle.choices
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((c) => ({ text: c.text, isCorrect: c.isCorrect })),
    });
  };

  const startCreate = () => {
    setEditingId(null);
    setError("");
    setSelectedFile(null);
    setPreviewUrl(null);
    reset(EMPTY_FORM);
  };

  // ฟังก์ชันเลือกไฟล์รูปภาพจากคอมพิวเตอร์
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file)); // สร้างพรีวิวชั่วคราว
    }
  };

  const onSubmit = async (data: AdminPuzzleFormData) => {
    try {
      setSaving(true);
      setError("");

      let finalImageUrl = data.imageUrl || null;

      // 1. ถ้าผู้ใช้เลือกไฟล์ใหม่จากคอม ให้ส่งไปอัปโหลดที่ API โฟลเดอร์ public/images ก่อน
      if (selectedFile) {
        const formData = new FormData();
        formData.append("image", selectedFile);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const uploadData = await uploadRes.json();
        if (!uploadData.success) {
          throw new Error(uploadData.message || "อัปโหลดรูปภาพไม่สำเร็จ");
        }
        finalImageUrl = uploadData.imagePath; // ได้ path เช่น /images/171000_name.png
      }

      const payload: PuzzlePayload = {
        title: data.title.trim(),
        description: (data.description || "").trim() || null,
        imageUrl: finalImageUrl,
        isActive: data.isActive,
        choices: data.choices.map((choice, index) => ({
          text: choice.text.trim(),
          isCorrect: choice.isCorrect,
          order: index,
        })),
      };

      if (editingId) {
        await apiFetch<ApiItemResponse<PuzzleAdmin>>(
          `/api/admin/puzzles/${editingId}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
      } else {
        await apiFetch<ApiItemResponse<PuzzleAdmin>>("/api/admin/puzzles", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      await fetchPuzzles();
      startCreate();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch<ApiMessageResponse>(`/api/admin/puzzles/${id}`, {
        method: "DELETE",
      });
      if (editingId === id) startCreate();
      await fetchPuzzles();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  // 🚪 Logout Execution
  const handleConfirmLogout = () => {
    removeToken();
    localStorage.removeItem("user");
    router.push("/login");
  };

  /* ---------------- Security Violation Modal ---------------- */
  if (securityViolation) {
    const isNoToken = securityViolation.type === "NO_TOKEN";

    return (
      <div className="fixed inset-0 z-50 bg-[#070a13]/90 backdrop-blur-md flex items-center justify-center p-4 font-mono">
        <div className="w-full max-w-lg bg-[#0f172a] border-2 border-rose-500/80 rounded-xl shadow-[0_0_30px_rgba(244,63,94,0.3)] overflow-hidden">
          <div className="bg-rose-950/80 border-b border-rose-500/50 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping"></span>
              <h2 className="text-rose-400 font-extrabold text-sm tracking-widest uppercase">
                [ SECURITY_BREACH_ALERT ]
              </h2>
            </div>
            <span className="text-[10px] text-rose-300/60 bg-rose-900/40 px-2 py-0.5 rounded border border-rose-800">
              ERR_CODE: {isNoToken ? "401_UNAUTHORIZED" : "403_FORBIDDEN"}
            </span>
          </div>

          <div className="p-6 space-y-6">
            <div className="bg-[#020617] border border-rose-950 rounded-lg p-4 font-mono text-xs text-rose-300/90 leading-relaxed space-y-2">
              <p className="text-slate-400">&gt; SYSTEM SCANNING INITIATED...</p>
              <p className="text-slate-400">&gt; TARGET: /ADMIN_CONSOLE</p>
              <p className="text-rose-400 font-bold">&gt; STATUS: ACCESS_DENIED</p>
              
              <div className="my-2 border-t border-rose-900/40"></div>

              {isNoToken ? (
                <p className="text-amber-300">
                  ⚠️ REASON: No valid authorization token found in session.
                </p>
              ) : (
                <p className="text-amber-300">
                  🚫 REASON: Account <span className="underline font-bold text-white">[{securityViolation.username}]</span> lacks ADMIN privileges.
                </p>
              )}
            </div>

            <div className="text-center">
              <p className="text-slate-300 text-sm font-sans font-medium">
                {isNoToken
                  ? "กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบก่อนเข้าใช้งาน"
                  : "บัญชีของคุณไม่มีสิทธิ์เข้าถึงส่วนควบคุมระบบ (Admin Area)"}
              </p>
            </div>

            <button
              onClick={() => router.replace(isNoToken ? "/login" : "/game")}
              className="w-full py-3.5 px-4 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm uppercase tracking-wider rounded-lg shadow-lg hover:shadow-rose-500/20 transition-all flex items-center justify-center gap-2"
            >
              <span>{isNoToken ? "▶ GO TO LOGIN GATE" : "▶ RETURN TO PLAYER ZONE"}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#0a1128] flex items-center justify-center text-cyan-400 font-mono text-sm">
        [ 🔒 VERIFYING ADMIN PRIVILEGES... ]
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#0a1128] text-slate-100 p-6 font-sans">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-8 border-b-2 border-slate-700/60 pb-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 text-xs font-bold tracking-wider bg-cyan-500 text-[#0a1128] rounded">
                ADMIN PRIVILEGE
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-wider uppercase text-white">
                Puzzle Control Console
              </h1>
            </div>
            <p className="text-sm text-slate-300 mt-1">
              Manage multiple-choice game stages & system rules.
            </p>
          </div>
          <nav className="flex gap-3">
            <Link
              href="/game"
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded transition"
            >
              ▶ Player Mode
            </Link>
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="px-4 py-2 text-sm font-semibold text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/80 rounded transition"
            >
              Logout
            </button>
          </nav>
        </header>

        {error && (
          <div className="mb-6 border border-rose-500/80 text-rose-200 bg-rose-950/60 px-4 py-3 text-sm rounded flex items-center gap-2">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Puzzle List */}
          <section className="lg:col-span-2 bg-[#1c2541] border border-slate-700/80 rounded-lg p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-700">
              <h2 className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                Active Puzzles
              </h2>
              <button
                type="button"
                onClick={startCreate}
                className="px-3 py-1 text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-[#0a1128] rounded transition"
              >
                + New
              </button>
            </div>

            {loading ? (
              <p className="text-sm text-slate-400">Loading puzzles data…</p>
            ) : puzzles.length === 0 ? (
              <p className="text-sm text-slate-400">
                No puzzles found. Click "+ New" to create one!
              </p>
            ) : (
              <ul className="space-y-3 max-h-[62vh] overflow-y-auto pr-1 custom-scrollbar">
                {puzzles.map((puzzle) => (
                  <li
                    key={puzzle.id}
                    className={`border p-3.5 rounded-md transition ${
                      editingId === puzzle.id
                        ? "border-cyan-400 bg-slate-800/90 shadow-md"
                        : "border-slate-700/80 bg-[#0a1128]/50 hover:border-slate-500"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-white truncate">
                          {puzzle.title}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          #{puzzle.id} · {puzzle.choices.length} choices ·{" "}
                          {puzzle.choices.filter((c) => c.isCorrect).length}{" "}
                          correct
                        </p>
                        <p
                          className={`text-[11px] font-semibold mt-1.5 uppercase tracking-widest ${
                            puzzle.isActive
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }`}
                        >
                          {puzzle.isActive ? "● active" : "○ inactive"}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadPuzzleIntoForm(puzzle)}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-slate-700 hover:bg-slate-600 rounded transition"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(puzzle.id)}
                          className="px-2.5 py-1 text-xs font-medium text-rose-300 bg-rose-950/50 hover:bg-rose-900/80 border border-rose-800/60 rounded transition"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Create / Edit Form */}
          <section className="lg:col-span-3 bg-[#1c2541] border border-slate-700/80 rounded-lg p-5 shadow-xl">
            <h2 className="text-lg font-bold uppercase tracking-wider text-white mb-4 pb-3 border-b border-slate-700">
              {editingId ? `Editing Puzzle #${editingId}` : "Create New Puzzle"}
            </h2>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="block text-xs uppercase font-semibold tracking-wider mb-1 text-slate-300">
                  Title *
                </label>
                <input
                  type="text"
                  {...register("title")}
                  className="w-full border border-slate-600 bg-[#0a1128] text-white px-3.5 py-2 rounded text-sm focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  placeholder="e.g. 1 + 1 = ?"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold tracking-wider mb-1 text-slate-300">
                  Description
                </label>
                <textarea
                  {...register("description")}
                  rows={3}
                  className="w-full border border-slate-600 bg-[#0a1128] text-white px-3.5 py-2 rounded text-sm focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  placeholder="Optional flavour text shown to players…"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.description.message}
                  </p>
                )}
              </div>

              {/* 📂 ส่วนอัปโหลดรูปภาพจากคอมพิวเตอร์ (แทนช่อง Image URL เดิม) */}
              <div>
                <label className="block text-xs uppercase font-semibold tracking-wider mb-1 text-slate-300">
                  Upload Puzzle Image (Select from Computer)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-cyan-500 file:text-[#0a1128] hover:file:bg-cyan-400 cursor-pointer border border-slate-600 bg-[#0a1128] rounded"
                />
                <input type="hidden" {...register("imageUrl")} />

                {/* แสดงตัวอย่างรูปภาพพรีวิว */}
                {previewUrl && (
                  <div className="mt-3">
                    <p className="text-xs text-slate-400 mb-1">Image Preview:</p>
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-28 h-28 object-cover rounded border border-slate-600"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register("isActive")}
                  className="h-4 w-4 rounded accent-cyan-400"
                />
                <span className="text-sm font-semibold text-slate-200">
                  Active (Visible to players)
                </span>
              </label>

              {/* Choices Fieldset */}
              <div className="border border-slate-700 bg-[#0a1128]/70 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs uppercase font-bold tracking-wider text-slate-300">
                    Choices (Exactly 4)
                  </p>
                  <p className="text-xs text-slate-400">
                    Tick all choices that are correct answers
                  </p>
                </div>

                <div className="space-y-3">
                  {fields.map((field, index) => (
                    <div
                      key={field.id}
                      className={`flex items-center gap-3 border p-2.5 rounded transition ${
                        field.isCorrect
                          ? "border-emerald-500/80 bg-emerald-950/30"
                          : "border-slate-700 bg-[#1c2541]"
                      }`}
                    >
                      <span className="w-7 h-7 shrink-0 flex items-center justify-center bg-slate-800 text-cyan-400 text-xs font-bold rounded border border-slate-600">
                        {String.fromCharCode(65 + index)}
                      </span>
                      <input
                        type="text"
                        {...register(`choices.${index}.text` as const)}
                        className="flex-1 min-w-0 border border-slate-600 bg-[#0a1128] text-white px-3 py-1.5 rounded text-sm focus:border-cyan-400 focus:outline-none"
                        placeholder={`Choice ${String.fromCharCode(65 + index)}`}
                      />
                      <label className="flex items-center gap-2 cursor-pointer select-none shrink-0 px-2 py-1 rounded bg-slate-800/80 border border-slate-700">
                        <input
                          type="checkbox"
                          {...register(`choices.${index}.isCorrect` as const)}
                          className="h-4 w-4 accent-emerald-400"
                        />
                        <span className="text-xs font-bold text-emerald-400">
                          Correct?
                        </span>
                      </label>
                    </div>
                  ))}
                </div>
                {errors.choices && (
                  <p className="mt-3 text-xs text-rose-400 font-semibold">
                    {errors.choices.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase tracking-wider rounded transition disabled:opacity-50"
              >
                {saving ? "SAVING..." : editingId ? "UPDATE PUZZLE" : "CREATE PUZZLE"}
              </button>
            </form>
          </section>
        </div>
      </div>
      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
      />
    </main>
  );
}