import { useState } from "react";
import { Balloon } from "../../components/Balloon";
import { Statement } from "../../components/Statement";
import { Button, Field, Tabs } from "../../components/ui";
import { plural } from "../../lib/format";
import { pairCases, splitCases } from "../../lib/tests";
import { toast } from "../../lib/toast";

const STARTER = `Describe the problem here.

## Input
What the program reads.

## Output
What it should print.

## Limits
- 1 ≤ n ≤ 100000`;

const BLANK = { title: "", statement: STARTER, tags: [], timeLimitMs: 2000, samples: 2, testCases: [{ input: "", output: "" }] };
const MAX_FILE = 4 * 1024 * 1024;

const TestFiles = ({ onLoad }) => {
  const [parts, setParts] = useState({ input: null, output: null });
  const read = (kind) => async (e) => {
    const file = e.target.files[0];
    if (!file) return setParts({ ...parts, [kind]: null });
    if (file.size > MAX_FILE) return toast.bad("That file is over 4 MB");
    setParts({ ...parts, [kind]: splitCases(await file.text()) });
  };
  const { input, output } = parts;
  const ready = input?.length && output?.length;
  const mismatch = ready && input.length !== output.length;
  return (
    <details className="test-files">
      <summary>Load tests from two files</summary>
      <p>One file holds all inputs and the other all outputs, in the same order. Leave a blank line between tests.</p>
      <div className="form-row">
        <Field label={`Inputs${input ? ` (${input.length} found)` : ""}`} id="t-in"><input id="t-in" type="file" accept=".txt,.in,text/plain" onChange={read("input")} /></Field>
        <Field label={`Outputs${output ? ` (${output.length} found)` : ""}`} id="t-out"><input id="t-out" type="file" accept=".txt,.out,.ans,text/plain" onChange={read("output")} /></Field>
      </div>
      {mismatch && <p className="field-error" role="alert">The files don't match: {plural(input.length, "input")} and {plural(output.length, "output")}.</p>}
      <Button kind="line" disabled={!ready || mismatch} onClick={() => onLoad(pairCases(input, output))}>Use these tests</Button>
    </details>
  );
};

export const ProblemForm = ({ letter, initial, onSave, onCancel }) => {
  const [p, setP] = useState(initial || BLANK);
  const [tags, setTags] = useState((initial?.tags || []).join(", "));
  const [view, setView] = useState("write");
  const set = (patch) => setP((old) => ({ ...old, ...patch }));
  const setTest = (i, patch) => set({ testCases: p.testCases.map((t, j) => (j === i ? { ...t, ...patch } : t)) });

  const submit = (e) => {
    e.preventDefault();
    const testCases = p.testCases.filter((t) => t.input.trim() || t.output.trim());
    if (!p.title.trim()) return toast.bad("Give the problem a title");
    if (!p.statement.trim() || p.statement === STARTER) return toast.bad("Write the statement first");
    if (!testCases.length) return toast.bad("Add at least one test");
    const missing = testCases.findIndex((t) => !t.output.trim());
    if (missing >= 0) return toast.bad(`Test ${missing + 1} has no expected output`);
    onSave({
      ...p,
      title: p.title.trim(),
      testCases,
      samples: Math.min(p.samples, testCases.length),
      tags: [...new Set(tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 6),
    });
  };

  return (
    <form className="problem-form" onSubmit={submit}>
      <header className="page-head"><div className="with-balloon"><Balloon letter={letter} size={44} /><h1>Problem {letter}</h1></div></header>
      <div className="form-row">
        <Field label="Title" id="q-title"><input id="q-title" className="input" maxLength={120} value={p.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Topics, separated by commas" id="q-tags"><input id="q-tags" className="input" placeholder="graphs, bfs" value={tags} onChange={(e) => setTags(e.target.value)} /></Field>
        <Field label="Time limit" id="q-time">
          <select id="q-time" className="input" value={p.timeLimitMs} onChange={(e) => set({ timeLimitMs: Number(e.target.value) })}>
            {[1000, 2000, 3000, 5000].map((ms) => <option key={ms} value={ms}>{ms / 1000} s</option>)}
          </select>
        </Field>
      </div>

      <Tabs label="Statement" value={view} onChange={setView} tabs={[{ id: "write", label: "Write" }, { id: "preview", label: "Preview" }]} />
      {view === "write" ? (
        <Field label="Statement" id="q-statement" hint="Use ## for a heading, - for a list, **bold** and `code`.">
          <textarea id="q-statement" className="input" rows={14} maxLength={20000} value={p.statement} onChange={(e) => set({ statement: e.target.value })} />
        </Field>
      ) : <div className="preview"><Statement text={p.statement} /></div>}

      <h2>Tests</h2>
      <p className="muted">The first {p.samples} are shown to everyone as examples. The rest stay hidden.</p>
      <Field label="Examples to show" id="q-samples">
        <select id="q-samples" className="input input-short" value={p.samples} onChange={(e) => set({ samples: Number(e.target.value) })}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
        </select>
      </Field>
      <TestFiles onLoad={(testCases) => { set({ testCases }); toast.good(`${plural(testCases.length, "test")} loaded`); }} />
      <ol className="tests">
        {p.testCases.map((t, i) => (
          <li key={i}>
            <div className="test-head">
              <h3>Test {i + 1}{i < p.samples ? ", shown as an example" : ""}</h3>
              {p.testCases.length > 1 && <Button kind="quiet" onClick={() => set({ testCases: p.testCases.filter((_, j) => j !== i) })}>Remove</Button>}
            </div>
            <div className="run-grid">
              <Field label="Input" id={`t-${i}-in`}><textarea id={`t-${i}-in`} className="input code-input" rows={3} spellCheck={false} value={t.input} onChange={(e) => setTest(i, { input: e.target.value })} /></Field>
              <Field label="Expected output" id={`t-${i}-out`}><textarea id={`t-${i}-out`} className="input code-input" rows={3} spellCheck={false} value={t.output} onChange={(e) => setTest(i, { output: e.target.value })} /></Field>
            </div>
          </li>
        ))}
      </ol>
      <Button kind="line" disabled={p.testCases.length >= 100} onClick={() => set({ testCases: [...p.testCases, { input: "", output: "" }] })}>Add a test</Button>
      <div className="form-actions">
        <Button kind="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit">Save problem</Button>
      </div>
    </form>
  );
};
