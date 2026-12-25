import { useMutation, useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { getProblem } from "../../api/problems";
import { runOnSamples } from "../../api/submission";
import { ProblemBalloon } from "../../components/Balloon";
import { Countdown } from "../../components/Countdown";
import { Seo } from "../../components/Seo";
import { Statement } from "../../components/Statement";
import { Button, Loaded, Loading, Tabs } from "../../components/ui";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { useDraft } from "../../hooks/useDraft";
import { useSubmission } from "../../hooks/useSubmission";
import { plural } from "../../lib/format";
import { LANGUAGES, TEMPLATES } from "../../lib/languages";
import { load, save } from "../../lib/storage";
import { toast } from "../../lib/toast";
import { ResultPanel } from "./ResultPanel";
import { Sample } from "./Sample";
import { Tries } from "./Tries";

const Editor = lazy(() => import("../../components/Editor").then((m) => ({ default: m.Editor })));

const ContestBar = ({ problem, onEnd }) => {
  const { contest } = problem;
  const live = contest.state === "live";
  const base = live ? `/contests/${contest.id}/problems` : "/problems";
  return (
    <nav className="contest-bar" aria-label={`Problems in ${contest.name}`}>
      <Link to={`/contests/${contest.id}`}>{contest.name}</Link>
      <span className="contest-bar-letters">
        {contest.problems.map((p) => (
          <Link key={p._id} to={`${base}/${p._id}`} title={p.title} aria-label={`Problem ${p.id}, ${p.title}`}
            aria-current={p._id === problem._id ? "page" : undefined}>{p.id}</Link>
        ))}
      </span>
      {live && <span className="contest-bar-clock">Ends in <Countdown to={new Date(contest.contestDate).getTime() + contest.duration} onDone={onEnd} /></span>}
    </nav>
  );
};

const Workspace = ({ problem, refetch }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: user } = useCurrentUser();
  const [language, setLanguage] = useState(() => {
    const last = load("language", "cpp");
    return TEMPLATES[last] ? last : "cpp";
  });
  const [code, setCode] = useDraft(`draft:${problem._id}:${language}`, TEMPLATES[language]);
  const [side, setSide] = useState("problem"); // left pane
  const [view, setView] = useState("problem"); // which pane a phone shows
  const { submission, judging, submit, clear } = useSubmission(problem._id);

  const run = useMutation({ mutationFn: runOnSamples, onError: toast.bad });
  const busy = run.isPending || judging;

  const start = (action) => {
    if (busy) return;
    if (!code.trim()) return toast.bad("Write some code first");
    setView("result");
    action({ code, language, problemId: problem._id });
  };
  const onRun = () => start((args) => { clear(); run.mutate(args); });
  const onSubmit = () => {
    // The draft is saved on this device, so it is still here after logging in.
    if (!user) return navigate(`/login?next=${encodeURIComponent(pathname)}`);
    start((args) => { run.reset(); submit(args); });
  };

  const changeLanguage = (e) => {
    setLanguage(e.target.value);
    save("language", e.target.value);
  };
  const reset = () => {
    if (code === TEMPLATES[language] || window.confirm("Replace your code with the empty starter?")) setCode(TEMPLATES[language]);
  };

  return (
    <div className="solve" data-view={view}>
      <ContestBar problem={problem} onEnd={refetch} />
      <div className="solve-switch">
        <Tabs label="Show" value={view} onChange={setView}
          tabs={[{ id: "problem", label: "Problem" }, { id: "code", label: "Code" }, { id: "result", label: "Result" }]} />
      </div>

      <section className="solve-problem" aria-label="Problem">
        <header className="solve-title">
          <ProblemBalloon letter={problem.id} progress={problem.progress} size={44} />
          <div>
            <h1>{problem.title}</h1>
            <p>
              {(problem.timeLimitMs / 1000).toLocaleString()} s for C++, more for the others.{" "}
              {problem.solvedBy ? `Solved by ${plural(problem.solvedBy, "person", "people")}.` : "Nobody has solved it yet."}
            </p>
          </div>
        </header>
        <Tabs label="Problem sections" value={side} onChange={setSide}
          tabs={[{ id: "problem", label: "Statement" }, { id: "tries", label: "Your tries" }]} />
        {side === "problem" ? (
          <>
            <Statement text={problem.statement} />
            <h2 className="samples-title">{problem.samples.length === 1 ? "Example" : "Examples"}</h2>
            {problem.samples.map((s, i) => <Sample key={i} number={i + 1} {...s} />)}
            {problem.tags.length > 0 && problem.contest.state !== "live" && (
              <details className="topics">
                <summary>Show topics (a small hint)</summary>
                <span className="tags">
                  {problem.tags.map((t) => <Link key={t} className="tag" to={`/problemset?topic=${encodeURIComponent(t)}`}>{t}</Link>)}
                </span>
              </details>
            )}
          </>
        ) : (
          <Tries problemId={problem._id} user={user} onUse={(s) => {
            setLanguage(s.language);
            // Written straight to storage, because the editor switches to that language's draft.
            save(`draft:${problem._id}:${s.language}`, s.code);
            if (s.language === language) setCode(s.code);
            setView("code");
          }} />
        )}
      </section>

      <section className="solve-code" aria-label="Your answer">
        <div className="solve-tools">
          <select className="input" aria-label="Language" value={language} onChange={changeLanguage}>
            {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
          <span className="saved">Saved on this device</span>
          <Button kind="quiet" onClick={reset}>Start over</Button>
        </div>
        <div className="solve-editor">
          <Suspense fallback={<Loading label="Opening the editor" />}>
            <Editor code={code} language={language} onChange={setCode} onRun={onRun} onSubmit={onSubmit} label="Your answer" />
          </Suspense>
        </div>
      </section>

      <section className="solve-result" aria-label="Result" aria-live="polite">
        <ResultPanel letter={problem.id} run={run} submission={submission} />
      </section>

      <div className="solve-actions">
        <Button kind="line" busy={run.isPending} disabled={busy} onClick={onRun} title="Ctrl Enter">Run examples</Button>
        <Button busy={judging} disabled={busy} onClick={onSubmit} title="Ctrl Shift Enter">{user ? "Submit" : "Log in to submit"}</Button>
      </div>
    </div>
  );
};

export const ProblemPage = () => {
  const { problemId } = useParams();
  const query = useQuery({ queryKey: ["problem", problemId], queryFn: () => getProblem(problemId) });
  return (
    <Loaded query={query}>
      {(problem) => (
        <>
          <Seo title={problem.title} noindex={problem.contest.state !== "past"}
            description={problem.statement.replace(/[#*`]/g, "").replace(/\s+/g, " ").slice(0, 155)} />
          <Workspace key={problem._id} problem={problem} refetch={query.refetch} />
        </>
      )}
    </Loaded>
  );
};
