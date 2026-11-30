"use client";

import { useEffect, useRef } from "react";
import styles from "./article-delete-dialog.module.css";

type ArticleDeleteDialogProps = {
  articleTitle: string;
  error?: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ArticleDeleteDialog({
  articleTitle,
  error,
  isDeleting,
  onCancel,
  onConfirm,
}: ArticleDeleteDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const trigger = document.activeElement;
    cancelButtonRef.current?.focus();
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isDeleting) onCancel();
      if (event.key === "Tab") {
        const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>(
          "button:not(:disabled)",
        );
        if (!buttons?.length) {
          event.preventDefault();
          dialogRef.current?.focus();
          return;
        }
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDeleting, onCancel]);

  return (
    <div className={styles.backdrop} role="presentation">
      <section
        aria-describedby="article-delete-description"
        aria-labelledby="article-delete-title"
        aria-modal="true"
        className={styles.dialog}
        role="dialog"
        ref={dialogRef}
        tabIndex={-1}
      >
        <p className={styles.eyebrow}>Permanent action</p>
        <h2 id="article-delete-title">Delete this article?</h2>
        <p id="article-delete-description">
          “{articleTitle}” and its related content will be permanently deleted.
          This cannot be undone.
        </p>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        <div className={styles.actions}>
          <button
            disabled={isDeleting}
            onClick={onCancel}
            ref={cancelButtonRef}
            type="button"
          >
            Cancel
          </button>
          <button
            className={styles.deleteButton}
            disabled={isDeleting}
            onClick={onConfirm}
            type="button"
          >
            {isDeleting ? "Deleting…" : "Delete article"}
          </button>
        </div>
      </section>
    </div>
  );
}
