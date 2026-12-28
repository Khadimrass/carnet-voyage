import { useEffect, useRef } from "react";
import { t } from "../langue";

interface Props {
  title: string;
  text: string;
  action: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmation avant une suppression définitive : l'arrière-plan s'assombrit, Échap ou un clic dehors annule. */
export function ConfirmDialog({ title, text, action, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div className="confirm__body">
        <h2 className="confirm__title" id="confirm-title">
          {title}
        </h2>
        <p className="confirm__text">{text}</p>
        <div className="confirm__actions">
          <button type="button" className="act btn btn--soft" onClick={onCancel}>
            {t("Annuler", "Cancel")}
          </button>
          <button type="button" className="act btn btn--danger" onClick={onConfirm}>
            {action}
          </button>
        </div>
      </div>
    </dialog>
  );
}
