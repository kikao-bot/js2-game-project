"use client";

interface LogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function LogoutModal({
  isOpen,
  onClose,
  onConfirm,
}: LogoutModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#070a13]/80 backdrop-blur-sm flex items-center justify-center p-4 font-sans animate-fade-in">
      <div className="w-full max-w-md bg-[#1c2541] border border-slate-700 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] overflow-hidden">
        {/* Header */}
        <div className="bg-[#0a1128] border-b border-slate-700/80 px-5 py-3.5 flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Confirm System Termination
          </h3>
        </div>

        {/* Body */}
        <div className="p-6 text-center space-y-3">
          <div className="w-12 h-12 bg-rose-950/60 border border-rose-800/80 text-rose-400 rounded-full flex items-center justify-center mx-auto text-xl">
            🚪
          </div>
          <p className="text-slate-200 font-semibold text-base">
            Are you sure you want to log out?
          </p>
          <p className="text-xs text-slate-400">
            Logging out will immediately terminate your active Admin Console session.
          </p>
        </div>

        {/* Actions */}
        <div className="bg-[#0a1128]/50 border-t border-slate-700/80 p-4 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded transition uppercase tracking-wider"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2.5 px-4 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded transition shadow-lg shadow-rose-900/30 uppercase tracking-wider"
          >
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}