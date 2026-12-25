const stamp = (value) => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, "");

/** Downloads a contest as an event any calendar app can open. */
export const downloadEvent = ({ id, title, start, durationMs }) => {
  const url = `${window.location.origin}/contests/${id}`;
  const text = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CodeFlow//Contests//EN",
    "BEGIN:VEVENT",
    `UID:${id}@codeflow`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start).getTime() + durationMs)}`,
    `SUMMARY:${title}`,
    `URL:${url}`,
    "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  link.download = "codeflow-contest.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
