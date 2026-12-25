import { useEffect, useRef } from "react";
import { useNow } from "../hooks/useNow";
import { formatCountdown } from "../lib/format";

/** Counts down to a moment and calls onDone once when it passes. */
export const Countdown = ({ to, onDone }) => {
  const now = useNow();
  const left = new Date(to).getTime() - now;
  const over = left <= 0;
  const fired = useRef(false);

  useEffect(() => {
    if (over && !fired.current) {
      fired.current = true;
      onDone?.();
    }
  }, [over, onDone]);

  return <time className="countdown" dateTime={new Date(to).toISOString()}>{formatCountdown(left)}</time>;
};
