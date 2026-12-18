import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useLatest } from "../lib/useLatest";
import { stack, syncInert } from "./dialogStack";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
  dismissable?: boolean;
  closeOnBackdrop?: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
}

export function Dialog({
  open,
  onClose,
  label,
  children,
  className = "",
  dismissable = true,
  closeOnBackdrop = true,
  initialFocus,
}: DialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useLatest(onClose);

  useEffect(() => {
    if (!open) return;
    const id = Symbol();
    stack.push(id);
    syncInert();
    const previous = panel.current?.contains(document.activeElement)
      ? null
      : (document.activeElement as HTMLElement | null);
    (initialFocus?.current ?? panel.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dismissable && stack[stack.length - 1] === id) {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(id), 1);
      syncInert();
      previous?.focus?.();
    };
  }, [open, dismissable, initialFocus, onCloseRef]);

  if (!open) return null;

  return createPortal(
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => {
        if (dismissable && closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`animate-pop-in panel relative max-h-full w-full overflow-auto rounded-2xl shadow-2xl outline-none ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
