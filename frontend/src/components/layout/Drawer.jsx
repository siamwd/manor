import { useEffect } from "react";
import { useLockBody } from "../../lib/hooks";
import Icon from "../ui/Icon";
import { cls } from "../../lib/format";

export default function Drawer({ open, onClose, side = "right", title, children, footer, width = "max-w-md" }) {
  useLockBody(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined}>
      <div className="absolute inset-0 animate-fade-in bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cls(
          "absolute top-0 bottom-0 flex w-full flex-col bg-white shadow-2xl",
          width,
          side === "right" ? "right-0 animate-slide-in-right" : "left-0 animate-slide-in-left",
        )}
      >
        {title !== undefined && (
          <div className="flex items-center justify-between border-b border-line px-6 py-5">
            <div className="text-sm font-semibold tracking-[0.18em] uppercase">{title}</div>
            <button onClick={onClose} aria-label="Close" className="-mr-2 p-2 text-ink hover:opacity-60">
              <Icon name="x" size={20} />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-line p-6">{footer}</div>}
      </div>
    </div>
  );
}
