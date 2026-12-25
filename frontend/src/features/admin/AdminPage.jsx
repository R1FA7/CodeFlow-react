import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useState } from "react";
import { acceptContest, getUnpublishedContests, rejectContest, searchPeople, setSetter } from "../../api/admin";
import { Balloon } from "../../components/Balloon";
import { Seo } from "../../components/Seo";
import { Statement } from "../../components/Statement";
import { Button, Dialog, Empty, Field, Loaded, PageHead, Tabs } from "../../components/ui";
import { formatDateTime, formatDuration, plural } from "../../lib/format";
import { toast } from "../../lib/toast";

/** The value a datetime-local input expects, in the viewer's own time zone. */
const toLocalInput = (value) => {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const Review = ({ contest, onClose }) => {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(contest.proposedDate ? toLocalInput(contest.proposedDate) : "");
  const [rejecting, setRejecting] = useState(false);
  const done = ({ message }) => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    queryClient.invalidateQueries({ queryKey: ["contests"] });
    toast.good(message);
    onClose();
  };
  const accept = useMutation({ mutationFn: acceptContest, onSuccess: done });
  const reject = useMutation({ mutationFn: rejectContest, onSuccess: done });
  const busy = accept.isPending || reject.isPending;
  const error = accept.error || reject.error;

  return (
    <Dialog title={contest.contestName} onClose={onClose} wide>
      <p>{formatDuration(contest.duration)}, sent by {contest.setter?.name || "a deleted account"}{contest.proposedDate && `, who asked for ${formatDateTime(contest.proposedDate)}`}.</p>
      {contest.problems.map((p) => (
        <details key={p.problemId} className="review-problem">
          <summary><Balloon letter={p.charId} size={24} /> {p.problemTitle} <span className="muted">{plural(p.testCount, "test")}</span></summary>
          <Statement text={p.statement} headingLevel="h3" />
        </details>
      ))}
      <form onSubmit={(e) => { e.preventDefault(); accept.mutate({ id: contest.contestId, date: new Date(date).toISOString() }); }}>
        <Field label="Start, in your time zone" id="a-date" error={error?.message}>
          <input id="a-date" className="input" type="datetime-local" required value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {rejecting ? (
          <div className="confirm">
            <p>Reject this contest? Its problems and tests are deleted for good.</p>
            <div className="dialog-actions">
              <Button kind="line" onClick={() => setRejecting(false)}>Keep it</Button>
              <Button kind="danger" busy={reject.isPending} disabled={busy} onClick={() => reject.mutate(contest.contestId)}>Reject contest</Button>
            </div>
          </div>
        ) : (
          <div className="dialog-actions">
            <Button kind="quiet" disabled={busy} onClick={() => setRejecting(true)}>Reject</Button>
            <Button type="submit" busy={accept.isPending} disabled={busy}>Schedule contest</Button>
          </div>
        )}
      </form>
    </Dialog>
  );
};

const Waiting = () => {
  const [open, setOpen] = useState(null);
  const query = useQuery({ queryKey: ["admin", "contests"], queryFn: getUnpublishedContests });
  return (
    <Loaded query={query}>
      {(contests) => contests.length ? (
        <>
          <ul className="contest-list">
            {contests.map((c) => (
              <li key={c.contestId}>
                <div>
                  <h2>{c.contestName}</h2>
                  <p>{plural(c.problems.length, "problem")}, {formatDuration(c.duration)}, from {c.setter?.name || "a deleted account"}{c.proposedDate && `. Asked for ${formatDateTime(c.proposedDate)}`}</p>
                </div>
                <Button onClick={() => setOpen(c)}>Review</Button>
              </li>
            ))}
          </ul>
          {open && <Review contest={open} onClose={() => setOpen(null)} />}
        </>
      ) : <Empty title="Nothing to review">Contests that people send in wait here until you pick a date.</Empty>}
    </Loaded>
  );
};

const People = () => {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const q = useDeferredValue(text.trim());
  const query = useQuery({ queryKey: ["admin", "people", q], queryFn: () => searchPeople(q), placeholderData: (old) => old });
  const change = useMutation({
    mutationFn: setSetter,
    onSuccess: ({ message }) => { queryClient.invalidateQueries({ queryKey: ["admin", "people"] }); toast.good(message); },
    onError: toast.bad,
  });
  return (
    <>
      <Field label="Find someone" id="a-people" hint="Anyone with a rating of 100 can host already. Here you can let others in sooner.">
        <input id="a-people" type="search" className="input" placeholder="Name or username" value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <Loaded query={query}>
        {(people) => people.length ? (
          <ul className="contest-list">
            {people.map((u) => (
              <li key={u._id}>
                <div><h2>{u.name}</h2><p>{u.username}{u.admin && ", admin"}</p></div>
                {!u.admin && (
                  <Button kind="line" busy={change.isPending && change.variables.id === u._id} onClick={() => change.mutate({ id: u._id, setter: !u.setter })}>
                    {u.setter ? "Stop hosting" : "Allow hosting"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : <Empty title={q ? "Nobody matches that" : "No one has been let in by hand yet"} />}
      </Loaded>
    </>
  );
};

export const AdminPage = () => {
  const [tab, setTab] = useState("waiting");
  return (
    <div className="page">
      <Seo title="Admin" noindex />
      <PageHead title="Admin" />
      <Tabs label="Admin" value={tab} onChange={setTab} tabs={[{ id: "waiting", label: "Contests to review" }, { id: "people", label: "Contest setters" }]} />
      {tab === "waiting" ? <Waiting /> : <People />}
    </div>
  );
};
