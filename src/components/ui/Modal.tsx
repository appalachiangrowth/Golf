"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { X } from "./Icons";
import { cn } from "@/lib/format";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** replaces the standard title bar (the custom header must render its own close button) */
  header?: React.ReactNode;
  /** extra classes for the scrolling body */
  bodyClassName?: string;
}

/** Quiet, accessible dialog (Esc or backdrop click to close). */
export default function Modal({ open, onClose, title, children, className, header, bodyClassName }: ModalProps) {
  // `cn` doesn't merge Tailwind classes, so only apply the default width when
  // the caller hasn't set its own (e.g. the booking modal's sm:max-w-4xl).
  const customWidth = /(^|\s)sm:max-w-/.test(className ?? "");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <button aria-label="Close dialog" className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-paper text-ink sm:rounded-2xl",
              !customWidth && "sm:max-w-xl",
              className,
            )}
          >
            {header ?? (
            <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
              <div className="text-[15px] font-semibold tracking-[-0.01em]">{title}</div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-full text-mute transition hover:bg-mist hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            )}
            <div className={cn("overflow-x-hidden overflow-y-auto px-6 py-6", bodyClassName)}>{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
