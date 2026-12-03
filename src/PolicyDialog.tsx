import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { policies, type PolicyName } from "./terms";

export default function PolicyDialog({ policy, onClose }: {
  policy: PolicyName | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = policy !== null;
  const policyDocument = policies[policy || "terms"];

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="success-dialog terms-dialog"
      aria-label={policyDocument.title}
      onClose={onClose}
    >
      <button
        type="button"
        className="success-dialog-close"
        aria-label={`Close ${policyDocument.title}`}
        autoFocus
        onClick={() => dialogRef.current?.close()}
      >
        <X size={22} aria-hidden="true" />
      </button>
      <h2>{policyDocument.title}</h2>
      <div className="terms-content">
        {policyDocument.markdown.trim().split(/\r?\n\s*\r?\n/).slice(1).map((block, index) =>
          block.startsWith("## ")
            ? <h3 key={index}>{block.slice(3)}</h3>
            : <p key={index}>{block}</p>
        )}
      </div>
      <div className="terms-dialog-actions">
        <a
          className="text-link"
          href={`data:text/markdown;charset=utf-8,${encodeURIComponent(policyDocument.markdown)}`}
          download={policyDocument.filename}
        >
          {policyDocument.downloadLabel}
        </a>
        <button type="button" className="button button--dark" onClick={() => dialogRef.current?.close()}>
          Close
        </button>
      </div>
    </dialog>
  );
}
