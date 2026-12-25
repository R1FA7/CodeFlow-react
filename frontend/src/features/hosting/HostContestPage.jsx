import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { createContest, getMyContests } from "../../api/contest";
import { Balloon } from "../../components/Balloon";
import { Seo } from "../../components/Seo";
import { Button, Empty, Field, PageHead } from "../../components/ui";
import { formatDateTime, formatDuration, plural } from "../../lib/format";
import { load, save } from "../../lib/storage";
import { toast } from "../../lib/toast";
import { ProblemForm } from "./ProblemForm";

const DRAFT = "host-draft";
const EMPTY = { level: "Beginner", minutes: 120, date: "", problems: [] };
const letter = (i) => String.fromCharCode(65 + i);

const STATE = {
  pending: () => "Waiting for an admin to pick a date",
  upcoming: (c) => `Starts ${formatDateTime(c.contestDate)}`,
  live: () => "Running now",
  past: (c) => `Ran ${formatDateTime(c.contestDate)}`,
};

const MyContests = () => {
  const { data = [] } = useQuery({ queryKey: ["contests", "mine"], queryFn: getMyContests });
  if (!data.length) return null;
  return (
    <section className="block">
      <h2>Your contests</h2>
      <ul className="contest-list">
        {data.map((c) => (
          <li key={c.id}>
            <div><h3>{c.contestName}</h3><p>{plural(c.problemCount, "problem")}, {formatDuration(c.duration)}. {STATE[c.state](c)}.</p></div>
            <Button kind="line" to={`/contests/${c.id}`}>Open</Button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const HostContestPage = () => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() => load(DRAFT, EMPTY));
  const [editing, setEditing] = useState(null); // an index, "new" or null
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => { save(DRAFT, form === EMPTY ? null : form); }, [form]);

  const send = useMutation({
    mutationFn: createContest,
    onSuccess: ({ message }) => {
      setForm(EMPTY);
      queryClient.invalidateQueries({ queryKey: ["contests", "mine"] });
      toast.good(message);
      window.scrollTo({ top: 0 });
    },
    onError: toast.bad,
  });

  const saveProblem = (problem) => {
    set({ problems: editing === "new" ? [...form.problems, problem] : form.problems.map((p, i) => (i === editing ? problem : p)) });
    setEditing(null);
  };
  const move = (i) => {
    const problems = [...form.problems];
    [problems[i - 1], problems[i]] = [problems[i], problems[i - 1]];
    set({ problems });
  };

  if (editing !== null) {
    const index = editing === "new" ? form.problems.length : editing;
    return (
      <div className="page">
        <Seo title="Host a contest" noindex />
        <ProblemForm letter={letter(index)} initial={form.problems[editing]} onSave={saveProblem} onCancel={() => setEditing(null)} />
      </div>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    if (!form.problems.length) return toast.bad("Add at least one problem first");
    send.mutate({
      level: form.level,
      duration: Number(form.minutes) * 60_000,
      contestDate: form.date ? new Date(form.date).toISOString() : "",
      problems: form.problems,
    });
  };

  return (
    <div className="page">
      <Seo title="Host a contest" noindex />
      <PageHead title="Host a contest">Send in a round. An admin checks it and sets the date. Your draft is saved on this device.</PageHead>
      <MyContests />
      <form className="block" onSubmit={submit}>
        <h2>New contest</h2>
        <div className="form-row">
          <Field label="Level" id="h-level">
            <select id="h-level" className="input" value={form.level} onChange={(e) => set({ level: e.target.value })}>
              {["Beginner", "Intermediate", "Expert"].map((l) => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Length in minutes" id="h-minutes">
            <input id="h-minutes" className="input" type="number" required min={10} max={1440} value={form.minutes} onChange={(e) => set({ minutes: e.target.value })} />
          </Field>
          <Field label="Date you'd like (optional)" id="h-date">
            <input id="h-date" className="input" type="datetime-local" value={form.date} onChange={(e) => set({ date: e.target.value })} />
          </Field>
        </div>
        <h3>Problems</h3>
        {form.problems.length ? (
          <ul className="problem-list">
            {form.problems.map((p, i) => (
              <li key={i}>
                <Balloon letter={letter(i)} size={32} />
                <span className="problem-name">{p.title}<span className="row-note">{plural(p.testCases.length, "test")}</span></span>
                <span className="row-buttons">
                  {i > 0 && <Button kind="quiet" onClick={() => move(i)}>Move up</Button>}
                  <Button kind="line" onClick={() => setEditing(i)}>Edit</Button>
                  <Button kind="quiet" onClick={() => window.confirm(`Remove "${p.title}"?`) && set({ problems: form.problems.filter((_, j) => j !== i) })}>Remove</Button>
                </span>
              </li>
            ))}
          </ul>
        ) : <Empty title="No problems yet">Most rounds have three to six, from easy to hard.</Empty>}
        <div className="form-actions">
          <Button kind="line" disabled={form.problems.length >= 26} onClick={() => setEditing("new")}>Add a problem</Button>
          <Button type="submit" busy={send.isPending}>Send for review</Button>
        </div>
      </form>
    </div>
  );
};
