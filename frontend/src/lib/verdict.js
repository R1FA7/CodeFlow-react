/** Verdicts arrive as words, such as "Wrong answer on test case 3". */
export const verdictOf = ({ message = "", status = "done" } = {}) => {
  if (status === "queued") return { tone: "wait", label: "In queue" };
  if (status === "running") return { tone: "wait", label: "Judging" };
  if (message === "Accepted") return { tone: "good", label: "Accepted" };
  const test = message.match(/^(.*) on test case (\d+)$/);
  const label = (test?.[1] || message || "Unknown").replace("Runtime Error", "Runtime error").replace("Compilation Error", "Compile error");
  const tone = /^(Compil|Judge)/.test(label) ? "plain" : "bad";
  return { tone, label, test: test ? Number(test[2]) : null };
};

export const isPending = (s) => s?.status === "queued" || s?.status === "running";
