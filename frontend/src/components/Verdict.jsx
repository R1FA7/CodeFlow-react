import { verdictOf } from "../lib/verdict";

export const Verdict = ({ submission }) => {
  const { tone, label, test } = verdictOf(submission);
  return (
    <span className={`verdict verdict-${tone}`}>
      {label}
      {test ? <span className="verdict-test"> on test {test}</span> : null}
    </span>
  );
};
