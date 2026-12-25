const date = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const dateTime = new Intl.DateTimeFormat(undefined, {
  weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
});

export const formatDate = (value) => (value ? date.format(new Date(value)) : "");
export const formatDateTime = (value) => (value ? dateTime.format(new Date(value)) : "");

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const formatDuration = (ms) => {
  const minutes = Math.round(ms / 60_000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
};

/** 1:04:09, or "2 days 4 h" when it is more than a day. */
export const formatCountdown = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  if (days) return `${plural(days, "day")} ${h} h`;
  const two = (n) => String(n).padStart(2, "0");
  return `${h}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
};

export const formatAgo = (value) => {
  const minutes = Math.round((Date.now() - new Date(value)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`;
  if (minutes < 7 * 24 * 60) return `${plural(Math.round(minutes / 1440), "day")} ago`;
  return formatDate(value);
};
