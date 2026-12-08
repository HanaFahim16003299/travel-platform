'use client';
// Modal component: Mohamed Hesham
import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  hideCloseButton?: boolean;
}

export function Modal({ open, title, onClose, children, hideCloseButton = false }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Links the dialog to its heading so screen readers announce the title.
  const titleId = useId();

  // The native dialog is opened and closed through methods, not a prop,
  // so we keep it in sync with `open` here.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // A click on the dimmed backdrop reports the dialog itself as its target
  // (the padding lives on an inner div), so target === dialog means the
  // click was outside the content.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Fires when the user presses Esc (the browser closes the dialog itself).
      // It also fires after our own close() call, but by then `open` is false,
      // so we skip it to avoid calling onClose twice.
      onClose={() => {
        if (open) onClose();
      }}
      onClick={handleClick}
      className="m-auto w-full max-w-md rounded-card p-0 backdrop:bg-black/50"
    >
      <div className="p-6">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <div className="mt-4">{children}</div>
        {!hideCloseButton && (
          <div className="mt-6 flex justify-end">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        )}
      </div>
    </dialog>
  );
}
