import { useEffect, useState } from "react";
import { subscribe } from "../lib/toast";

export const Toaster = () => {
  const [items, setItems] = useState([]);

  useEffect(
    () =>
      subscribe((item) => {
        setItems((all) => [...all.slice(-2), item]);
        setTimeout(() => setItems((all) => all.filter((i) => i.id !== item.id)), item.tone === "bad" ? 7000 : 4000);
      }),
    []
  );

  return (
    <div className="toasts" aria-live="polite">
      {items.map((i) => (
        <button key={i.id} type="button" className={`toast toast-${i.tone}`} title="Dismiss"
          onClick={() => setItems((all) => all.filter((x) => x.id !== i.id))}>
          {i.text}
        </button>
      ))}
    </div>
  );
};
