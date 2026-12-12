import { createContext, useCallback, useContext, useState } from "react";
import Icon from "../components/ui/Icon";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (message, type = "success", options = {}) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((t) => [...t.slice(-3), { id, message, type, ...options }]);
      setTimeout(() => dismiss(id), options.duration || (type === "error" ? 5000 : 3200));
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Errors: top-centre in red so they are seen immediately. Others: bottom. */}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-4 sm:top-5" aria-live="assertive">
        {toasts
          .filter((t) => t.type === "error")
          .map((t) => (
            <ToastItem key={t.id} t={t} dismiss={dismiss} />
          ))}
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6" aria-live="polite">
        {toasts
          .filter((t) => t.type !== "error")
          .map((t) => (
            <ToastItem key={t.id} t={t} dismiss={dismiss} />
          ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ t, dismiss }) {
  const error = t.type === "error";
  return (
    <div
      role={error ? "alert" : "status"}
      className={
        error
          ? "pointer-events-auto flex w-full max-w-md animate-toast-in items-center gap-3 border-l-4 border-white/70 bg-sale px-4 py-3.5 text-sm font-medium text-white shadow-[0_18px_40px_-12px_rgba(180,35,24,.6)]"
          : "pointer-events-auto flex w-full max-w-sm animate-fade-up items-center gap-3 bg-ink px-4 py-3.5 text-sm text-white shadow-2xl"
      }
    >
      <span className={error ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-sale" : "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-ink"}>
        <Icon name={error ? "alert" : "check"} size={14} stroke={2.4} />
      </span>
      <span className="flex-1">{t.message}</span>
      {t.action && (
        <button
          onClick={() => {
            t.action.onClick();
            dismiss(t.id);
          }}
          className="text-xs font-semibold tracking-wider uppercase underline underline-offset-4"
        >
          {t.action.label}
        </button>
      )}
      {error && (
        <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="-mr-1 p-1 text-white/80 hover:text-white">
          <Icon name="x" size={16} />
        </button>
      )}
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext);
}
