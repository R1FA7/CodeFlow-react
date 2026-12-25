import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { getSubmission } from "../../api/submission";
import { Button, Dialog, Loaded, Loading } from "../../components/ui";
import { Verdict } from "../../components/Verdict";
import { formatDateTime } from "../../lib/format";
import { languageLabel, normalizeLanguage } from "../../lib/languages";
import { toast } from "../../lib/toast";

const Editor = lazy(() => import("../../components/Editor").then((m) => ({ default: m.Editor })));

export const SubmissionDialog = ({ id, onClose, onUse }) => {
  const query = useQuery({ queryKey: ["submission", id], queryFn: () => getSubmission(id) });
  const copy = (code) => navigator.clipboard.writeText(code).then(() => toast.good("Code copied"), () => toast.bad("Your browser blocked copying"));
  return (
    <Dialog title={query.data?.problem?.title || "Submission"} onClose={onClose} wide>
      <Loaded query={query}>
        {(s) => (
          <>
            <p className="submission-facts">
              <Verdict submission={s} /> {languageLabel(s.language)}, sent {formatDateTime(s.submittedAt)}
              {s.timeMs !== undefined && `, slowest test ${s.timeMs} ms`}
            </p>
            {s.detail && <pre className="output output-bad">{s.detail}</pre>}
            <div className="submission-code">
              <Suspense fallback={<Loading />}><Editor code={s.code} language={normalizeLanguage(s.language)} readOnly label="Submitted code" /></Suspense>
            </div>
            <div className="dialog-actions">
              <Button kind="line" onClick={() => copy(s.code)}>Copy code</Button>
              {onUse && <Button onClick={() => onUse({ code: s.code, language: normalizeLanguage(s.language) })}>Continue from this</Button>}
              {!onUse && s.problem && <Button to={`/problems/${s.problem._id}`}>Open the problem</Button>}
            </div>
          </>
        )}
      </Loaded>
    </Dialog>
  );
};
