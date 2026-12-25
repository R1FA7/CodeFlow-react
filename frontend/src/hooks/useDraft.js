import { useEffect, useState } from "react";
import { load, save } from "../lib/storage";

/** Text that survives a reload. Each key keeps its own draft and falls back to `initial`. */
export const useDraft = (key, initial) => {
  const [draft, setDraft] = useState(() => ({ key, text: load(key, initial) }));
  // Another problem or language was opened, so switch to its draft during this render.
  const current = draft.key === key ? draft : { key, text: load(key, initial) };
  if (current !== draft) setDraft(current);

  useEffect(() => {
    save(key, current.text === initial ? null : current.text);
  }, [key, current.text, initial]);

  return [current.text, (text) => setDraft({ key, text })];
};
