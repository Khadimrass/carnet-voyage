import { useEffect } from "react";
import { Icon } from "../icons";

export interface ToastData {
  text: string;
  /** Présent si l'action peut être annulée. */
  undo?: () => Promise<unknown>;
}

/** Confirme qu'une action a marché. Reste plus longtemps quand on peut encore annuler. */
export function Toast({ data, onClose }: { data: ToastData; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, data.undo ? 7000 : 3000);
    return () => clearTimeout(t);
  }, [data, onClose]);

  return (
    <div className="toast">
      <span className="toast__check">
        <Icon name="check" size={18} stroke={2.6} />
      </span>
      <span className="toast__text">{data.text}</span>
      {data.undo && (
        <button
          type="button"
          className="toast__btn"
          onClick={async () => {
            await data.undo!();
            onClose();
          }}
        >
          Annuler
        </button>
      )}
    </div>
  );
}
