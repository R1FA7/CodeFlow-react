/**
 * Shows a problem statement written in a small part of Markdown: ## headings,
 * - lists, **bold**, `code` and ``` blocks. It builds React elements and never
 * raw HTML, so a statement can't carry a script.
 */
const inline = (text) =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return part;
  });

const toBlocks = (text) => {
  const blocks = [];
  let fence = null;
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const last = blocks.at(-1);
    if (line.startsWith("```")) {
      if (fence) fence = null;
      else blocks.push((fence = { type: "pre", lines: [] }));
    } else if (fence) fence.lines.push(line);
    else if (!line.trim()) blocks.push({ type: "gap" });
    else if (/^#{1,3} /.test(line)) blocks.push({ type: "h", lines: [line.replace(/^#+ /, "")] });
    else if (/^\s*[-*] /.test(line)) {
      const item = line.replace(/^\s*[-*] /, "");
      if (last?.type === "ul") last.lines.push(item);
      else blocks.push({ type: "ul", lines: [item] });
    } else if (last?.type === "p") last.lines.push(line);
    else blocks.push({ type: "p", lines: [line] });
  }
  return blocks.filter((b) => b.type !== "gap");
};

export const Statement = ({ text, headingLevel: H = "h2" }) => (
  <div className="statement">
    {toBlocks(text || "").map((b, i) => {
      if (b.type === "h") return <H key={i}>{inline(b.lines[0])}</H>;
      if (b.type === "ul") return <ul key={i}>{b.lines.map((l, j) => <li key={j}>{inline(l)}</li>)}</ul>;
      if (b.type === "pre") return <pre key={i}>{b.lines.join("\n")}</pre>;
      // Older statements rely on their own line breaks, so keep them.
      return <p key={i}>{inline(b.lines.join("\n"))}</p>;
    })}
  </div>
);
