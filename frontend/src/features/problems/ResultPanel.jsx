import { Balloon } from "../../components/Balloon";
import { Loading } from "../../components/ui";
import { Verdict } from "../../components/Verdict";
import { isPending, verdictOf } from "../../lib/verdict";

const HELP = {
  "Wrong answer": "The program finished, but its output is not what the test expects. Try small and extreme inputs from the limits.",
  "Time limit exceeded": "The program was still running when time ran out. A faster approach is usually needed for the largest inputs.",
  "Runtime error": "The program crashed. Look for an index out of range, a division by zero or very deep recursion.",
  "Output limit exceeded": "The program printed far too much. Look for a loop that never ends.",
  "Judge error": "This one is on us, and it doesn't count as a try. Submit it again.",
};

const Judged = ({ letter, submission: s }) => {
  if (isPending(s)) {
    const { testsPassed = 0, testsTotal = 0 } = s;
    return (
      <div className="judging">
        <p><span className="spinner" aria-hidden="true" /> {s.status === "running" ? `Running test ${testsPassed + 1} of ${testsTotal}` : "Waiting for the judge"}</p>
        <progress max={testsTotal || 1} value={testsPassed} aria-label="Tests passed" />
      </div>
    );
  }
  const { label } = verdictOf(s);
  if (label === "Accepted") {
    return (
      <div className="accepted">
        <Balloon letter={letter} size={64} string={44} className="rise" />
        <div>
          <p className="accepted-title">Accepted</p>
          <p>All {s.testsTotal} tests passed. The slowest took {s.timeMs} ms.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="rejected">
      <p className="rejected-title"><Verdict submission={s} /></p>
      {HELP[label] && <p>{HELP[label]}</p>}
      {s.detail && <pre className="output output-bad">{s.detail}</pre>}
    </div>
  );
};

const RunCase = ({ number, result: r }) => {
  const ok = r.verdict === "Accepted";
  return (
    <details className="run-case" open={!ok}>
      <summary>
        Example {number} <Verdict submission={{ message: ok ? "Accepted" : r.verdict }} /> <span className="muted">{r.timeMs} ms</span>
      </summary>
      <div className="run-grid">
        <div><h3>Your output</h3><pre className={`output ${ok ? "" : "output-bad"}`}>{r.actual || "Nothing was printed"}</pre></div>
        <div><h3>Expected</h3><pre className="output">{r.expected}</pre></div>
      </div>
      {r.stderr && <><h3>Error output</h3><pre className="output output-bad">{r.stderr}</pre></>}
    </details>
  );
};

const Ran = ({ data }) => {
  if (!data.results) {
    return <div className="rejected"><p className="rejected-title"><Verdict submission={data} /></p><pre className="output output-bad">{data.detail}</pre></div>;
  }
  const passed = data.results.filter((r) => r.verdict === "Accepted").length;
  return (
    <>
      <p className="run-summary">{passed === data.results.length ? "Your output matches every example." : `${passed} of ${data.results.length} examples match.`}</p>
      {data.results.map((r, i) => <RunCase key={i} number={i + 1} result={r} />)}
    </>
  );
};

export const ResultPanel = ({ letter, run, submission }) => {
  if (submission) return <Judged letter={letter} submission={submission} />;
  if (run.isPending) return <Loading label="Running the examples" />;
  if (run.data) return <Ran data={run.data} />;
  return (
    <p className="muted result-empty">
      Run the examples to check your output. Submit when you are ready for the hidden tests.
    </p>
  );
};
