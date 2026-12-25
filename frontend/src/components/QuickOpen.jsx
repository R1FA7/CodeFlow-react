import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProblems } from "../api/problems";
import { ProblemBalloon } from "./Balloon";
import { Dialog } from "./ui";

const PAGES = [
  ["Contests", "/contests"], ["Problems", "/problemset"], ["Leaderboard", "/leaderboard"], ["Playground", "/playground"],
];
const OWN_PAGES = [["Overview", "/overview"], ["Submissions", "/submissions"], ["Shared code", "/snippets"], ["Settings", "/settings"]];

export const QuickOpen = ({ user, onClose }) => {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const { data: problems = [] } = useQuery({ queryKey: ["problems"], queryFn: getProblems });

  const q = text.trim().toLowerCase();
  const pages = [...PAGES, ...(user ? OWN_PAGES : [])]
    .filter(([label]) => label.toLowerCase().includes(q))
    .map(([label, to]) => ({ key: to, to, label }));
  const found = problems
    .filter((p) => q && `${p.title} ${p.round}${p.id} ${p.tags.join(" ")}`.toLowerCase().includes(q))
    .slice(0, 8)
    .map((p) => ({ key: p._id, to: `/problems/${p._id}`, label: p.title, note: `Round ${p.round}`, problem: p }));
  const items = [...found, ...pages];
  const current = Math.min(active, items.length - 1);

  const open = (item) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && items.length) {
      e.preventDefault();
      setActive((current + step + items.length) % items.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      open(items[current]);
    }
  };

  return (
    <Dialog title="Find a problem or page" onClose={onClose}>
      <input
        autoFocus
        type="search"
        className="input"
        placeholder="Name, topic or round, like 3B"
        aria-label="Find a problem or page"
        role="combobox"
        aria-expanded="true"
        aria-controls="quick-list"
        aria-activedescendant={items[current] ? `quick-${current}` : undefined}
        value={text}
        onChange={(e) => { setText(e.target.value); setActive(0); }}
        onKeyDown={onKeyDown}
      />
      <ul className="quick-list" id="quick-list" role="listbox" aria-label="Matches">
        {items.map((item, i) => (
          <li key={item.key} id={`quick-${i}`} role="option" aria-selected={i === current}
            onPointerMove={() => setActive(i)} onClick={() => open(item)}>
            {item.problem && <ProblemBalloon letter={item.problem.id} progress={item.problem.progress} size={22} />}
            <span>{item.label}</span>
            {item.note && <span className="muted">{item.note}</span>}
          </li>
        ))}
      </ul>
      {!items.length && <p className="muted">Nothing matches "{text}".</p>}
    </Dialog>
  );
};
