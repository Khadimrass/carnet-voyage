import { useEffect } from "react";
import { DrawnCheck } from "./ActionButton";
import { t } from "../langue";

export interface ToastData {
  text: string;
  /** Présent si l'action peut être annulée. */
  undo?: () => Promise<unknown>;
}

/** Confirme qu'une action a marché. Reste plus longtemps quand on peut encore annuler. */
export function Toast({ data, onClose }: { data: ToastData; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, data.undo ? 7000 : 3000);
    return () => clearTimeout(timer);
  }, [data, onClose]);

  return (
    <div className="toast">
      <span className="toast__check">
        <DrawnCheck />
      </span>
      <span className="toast__text">{data.text}</span>
      {data.undo && (
        <button
          type="button"
          className="act toast__btn"
          onClick={async () => {
            await data.undo!();
            onClose();
          }}
        >
          {t("Annuler", "Undo")}
        </button>
      )}
    </div>
  );
}
