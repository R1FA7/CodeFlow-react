import { useMutation, useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getSharedCode, storeCode } from "../../api/codeShare";
import { runPlaygroundCode } from "../../api/submission";
import { Seo } from "../../components/Seo";
import { Button, Dialog, Field, Loaded, Loading } from "../../components/ui";
import { Verdict } from "../../components/Verdict";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { useDraft } from "../../hooks/useDraft";
import { formatDate, plural } from "../../lib/format";
import { HELLO, LANGUAGES, normalizeLanguage } from "../../lib/languages";
import { load, save } from "../../lib/storage";
import { toast } from "../../lib/toast";

const Editor = lazy(() => import("../../components/Editor").then((m) => ({ default: m.Editor })));

const ShareDialog = ({ snippet, onClose }) => {
  const [title, setTitle] = useState("");
  const share = useMutation({ mutationFn: storeCode, onError: toast.bad });
  const url = share.data && `${window.location.origin}/playground/share/${share.data.shareId}`;
  const copy = () => navigator.clipboard.writeText(url).then(() => toast.good("Link copied"), () => toast.bad("Your browser blocked copying. Select the link instead."));
  return (
    <Dialog title="Share this code" onClose={onClose}>
      {url ? (
        <>
          <Field label="Link" id="share-link"><input id="share-link" className="input" readOnly value={url} onFocus={(e) => e.target.select()} /></Field>
          <div className="dialog-actions"><Button onClick={copy}>Copy link</Button></div>
        </>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); share.mutate({ ...snippet, description: title }); }}>
          <p>Anyone with the link can read the code, the input and your username. You can delete it later under Shared code.</p>
          <Field label="Title (optional)" id="share-title"><input id="share-title" className="input" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <div className="dialog-actions"><Button type="submit" busy={share.isPending}>Create link</Button></div>
        </form>
      )}
    </Dialog>
  );
};

const Output = ({ run }) => {
  if (run.isPending) return <Loading label="Running" />;
  if (!run.data) return <p className="muted">Press Run to see what the program prints.</p>;
  const { message, stdout, stderr, detail, timeMs } = run.data;
  return (
    <>
      {message !== "OK" && <p><Verdict submission={{ message }} /></p>}
      {detail && <pre className="output output-bad">{detail}</pre>}
      {(stdout || message === "OK") && <pre className="output">{stdout || "The program finished without printing anything."}</pre>}
      {stderr && <pre className="output output-bad">{stderr}</pre>}
      {timeMs !== undefined && <p className="muted">{timeMs} ms</p>}
    </>
  );
};

const Playground = ({ shared }) => {
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const [language, setLanguage] = useState(() => {
    if (shared) return normalizeLanguage(shared.language);
    const last = load("language", "cpp");
    return HELLO[last] ? last : "cpp";
  });
  const original = shared && normalizeLanguage(shared.language) === language ? shared.code : HELLO[language];
  const [code, setCode] = useDraft(`play:${shared?.shareId || "own"}:${language}`, original);
  const [stdin, setStdin] = useDraft(`play:${shared?.shareId || "own"}:input`, shared ? shared.stdin : "world");
  const [sharing, setSharing] = useState(false);
  const run = useMutation({ mutationFn: runPlaygroundCode, onError: toast.bad });

  const start = () => {
    if (run.isPending) return;
    if (!code.trim()) return toast.bad("Write some code first");
    run.mutate({ code, language, stdin });
  };
  const share = () => {
    if (!user) {
      toast.good("Log in to share. Your code stays here.");
      return navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
    if (!code.trim()) return toast.bad("Write some code first");
    setSharing(true);
  };

  return (
    <div className="play">
      <header className="play-head">
        <div>
          <h1>{shared ? shared.description || "Shared code" : "Playground"}</h1>
          {shared && (
            <p>
              {shared.author ? <>By <Link to={`/u/${shared.author.username}`}>{shared.author.name}</Link></> : "By someone who left"}, {formatDate(shared.createdAt)}, {plural(shared.views, "view")}.
              Your changes stay on this device.
            </p>
          )}
        </div>
        <div className="play-tools">
          <select className="input" aria-label="Language" value={language} onChange={(e) => { setLanguage(e.target.value); if (!shared) save("language", e.target.value); }}>
            {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
          <Button kind="quiet" disabled={code === original} onClick={() => window.confirm("Replace your code with the original?") && setCode(original)}>Start over</Button>
          <Button kind="line" onClick={share}>Share</Button>
          <Button busy={run.isPending} onClick={start} title="Ctrl Enter">Run</Button>
        </div>
      </header>
      <section className="play-editor" aria-label="Code">
        <Suspense fallback={<Loading label="Opening the editor" />}>
          <Editor code={code} language={language} onChange={setCode} onRun={start} />
        </Suspense>
      </section>
      <section className="play-io">
        <Field label="Input" id="stdin">
          <textarea id="stdin" className="input code-input" spellCheck={false} rows={5} value={stdin} onChange={(e) => setStdin(e.target.value)} />
        </Field>
        <div className="play-output" aria-live="polite">
          <h2>Output</h2>
          <Output run={run} />
        </div>
      </section>
      {sharing && <ShareDialog snippet={{ code, language, stdin }} onClose={() => setSharing(false)} />}
    </div>
  );
};

const Shared = ({ shareId }) => {
  // Fetched once: each request counts as a view.
  const query = useQuery({ queryKey: ["snippet", shareId], queryFn: () => getSharedCode(shareId), staleTime: Infinity });
  return (
    <Loaded query={query}>
      {(shared) => <><Seo title={shared.description || "Shared code"} noindex /><Playground key={shareId} shared={shared} /></>}
    </Loaded>
  );
};

export const PlaygroundPage = () => {
  const { shareId } = useParams();
  if (shareId) return <Shared shareId={shareId} />;
  return (
    <>
      <Seo title="Playground" description="Run C++, Python, Java or JavaScript in your browser with your own input. Free, with no account needed." />
      <Playground />
    </>
  );
};
