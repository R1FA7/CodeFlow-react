import { Button } from "../../components/ui";
import { toast } from "../../lib/toast";

const copy = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.good("Input copied");
  } catch {
    toast.bad("Your browser blocked copying. Select the text instead.");
  }
};

export const Sample = ({ number, input, output }) => (
  <div className="sample" role="group" aria-label={`Example ${number}`}>
    <div>
      <div className="sample-head"><h3>Input</h3><Button kind="quiet" onClick={() => copy(input)}>Copy</Button></div>
      <pre tabIndex={0}>{input}</pre>
    </div>
    <div>
      <div className="sample-head"><h3>Output</h3></div>
      <pre tabIndex={0}>{output}</pre>
    </div>
  </div>
);
