import { ProblemBalloon } from "../../components/Balloon";
import { Verdict } from "../../components/Verdict";
import { formatAgo } from "../../lib/format";
import { languageLabel } from "../../lib/languages";

export const SubmissionList = ({ items, onOpen, showProblem = true }) => (
  <table className="rows">
    <thead>
      <tr>
        {showProblem && <th scope="col" colSpan={2}>Problem</th>}
        <th scope="col">Result</th>
        <th scope="col" className="hide-sm">Language</th>
        <th scope="col" className="num hide-sm">Time</th>
        <th scope="col">Sent</th>
      </tr>
    </thead>
    <tbody>
      {items.map((s) => (
        <tr key={s._id}>
          {showProblem && (
            <>
              <td className="rows-balloon"><ProblemBalloon letter={s.problem?.id || "?"} progress={s.message === "Accepted" ? "solved" : "tried"} size={26} /></td>
              <th scope="row"><button type="button" className="row-link" onClick={() => onOpen(s._id)}>{s.problem?.title || "Deleted problem"}</button></th>
            </>
          )}
          <td>
            {showProblem ? <Verdict submission={s} />
              : <button type="button" className="row-link" onClick={() => onOpen(s._id)}><Verdict submission={s} /></button>}
          </td>
          <td className="hide-sm">{languageLabel(s.language)}</td>
          <td className="num hide-sm">{s.timeMs !== undefined ? `${s.timeMs} ms` : ""}</td>
          <td className="nowrap">{formatAgo(s.submittedAt)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);
