import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

type ModalProps = {
  title: string;
  isPending: boolean;
  onClose: () => void;
  children: ReactNode;
};

/** Open for as long as it is mounted. */
export function Modal({ title, isPending, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // The cleanup also runs when Next.js hides the page on navigation.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (isPending) event.preventDefault();
      }}
      onClose={(event) => {
        // Strict Mode closes and reopens the dialog before this event arrives.
        if (!event.currentTarget.open) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg border-t-8 border-foreground bg-background p-6 text-foreground shadow-2xl backdrop:bg-black/60 sm:p-8"
    >
      <h2 id={titleId} className="mb-6 text-2xl font-bold tracking-tight">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
