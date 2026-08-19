"use client";

interface PixelModalProps {
  isOpen: boolean;
  title: string;
  badgeText?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDanger?: boolean;
}

export default function PixelModal({
  isOpen,
  title,
  badgeText = "SYSTEM ALERT",
  message,
  confirmText = "CONFIRM",
  cancelText = "CANCEL",
  onConfirm,
  onCancel,
  isDanger = false,
}: PixelModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div
        className={`w-full max-w-sm bg-[#1c2541] border-4 p-6 shadow-[8px_8px_0px_0px_#000] text-center animate-in fade-in zoom-in-95 duration-100 ${
          isDanger ? "border-rose-500" : "border-cyan-500"
        }`}
      >
        <span
          className={`inline-block border-2 text-[10px] font-black px-2 py-0.5 tracking-widest uppercase mb-3 ${
            isDanger
              ? "border-rose-400 bg-rose-950 text-rose-300"
              : "border-cyan-400 bg-cyan-950 text-cyan-300"
          }`}
        >
          [{badgeText}]
        </span>
        <h3 className="text-lg font-black text-white tracking-wider uppercase mb-2">
          {title}
        </h3>
        <p className="text-xs text-slate-300 mb-6 font-bold leading-relaxed">
          {message}
        </p>
        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 font-black py-2.5 px-4 border-2 text-xs uppercase tracking-widest shadow-[3px_3px_0px_0px_#000] transition-none active:translate-x-0.5 active:translate-y-0.5 ${
              isDanger
                ? "bg-rose-600 hover:bg-rose-500 text-white border-rose-300"
                : "bg-cyan-500 hover:bg-cyan-400 text-[#0a1128] border-cyan-300"
            }`}
          >
            [{confirmText}]
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-slate-800 hover:bg-slate-700 active:translate-x-0.5 active:translate-y-0.5 text-slate-300 font-bold py-2.5 px-4 border-2 border-slate-600 text-xs uppercase tracking-widest shadow-[3px_3px_0px_0px_#000] transition-none"
          >
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  );
}