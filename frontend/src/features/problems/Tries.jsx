import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { getSubmissions } from "../../api/submission";
import { Button, Empty, Loaded } from "../../components/ui";
import { SubmissionDialog } from "../submissions/SubmissionDialog";
import { SubmissionList } from "../submissions/SubmissionList";

export const Tries = ({ problemId, user, onUse }) => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(null);
  const query = useQuery({
    queryKey: ["submissions", { problem: problemId }],
    queryFn: () => getSubmissions({ problem: problemId }),
    enabled: !!user,
  });
  if (!user) {
    return <Empty title="Log in to see your tries" action={<Button kind="line" to={`/login?next=${encodeURIComponent(pathname)}`}>Log in</Button>} />;
  }
  return (
    <Loaded query={query}>
      {({ items }) => (
        <>
          {items.length
            ? <SubmissionList items={items} onOpen={setOpen} showProblem={false} />
            : <Empty title="No tries yet">What you submit for this problem is listed here.</Empty>}
          {open && <SubmissionDialog id={open} onClose={() => setOpen(null)} onUse={(s) => { onUse(s); setOpen(null); }} />}
        </>
      )}
    </Loaded>
  );
};
