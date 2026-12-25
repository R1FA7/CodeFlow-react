import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getSubmissions } from "../../api/submission";
import { Seo } from "../../components/Seo";
import { Button, Empty, Loaded, PageHead, Tabs } from "../../components/ui";
import { plural } from "../../lib/format";
import { isPending } from "../../lib/verdict";
import { SubmissionDialog } from "./SubmissionDialog";
import { SubmissionList } from "./SubmissionList";

const FILTERS = [{ id: "", label: "All" }, { id: "accepted", label: "Accepted" }, { id: "rejected", label: "Not accepted" }];

export const SubmissionsPage = () => {
  const [verdict, setVerdict] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const query = useQuery({
    queryKey: ["submissions", { verdict, page }],
    queryFn: () => getSubmissions({ verdict, page }),
    placeholderData: keepPreviousData,
    refetchInterval: (q) => (q.state.data?.items.some(isPending) ? 1500 : false),
  });

  return (
    <div className="page">
      <Seo title="Your submissions" noindex />
      <PageHead title="Submissions">{query.data && plural(query.data.total, "submission")}</PageHead>
      <Tabs label="Filter by result" tabs={FILTERS} value={verdict} onChange={(v) => { setVerdict(v); setPage(1); }} />
      <Loaded query={query}>
        {({ items, pages }) => items.length ? (
          <>
            <SubmissionList items={items} onOpen={setOpen} />
            {pages > 1 && (
              <nav className="pager" aria-label="Pages">
                <Button kind="line" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</Button>
                <span>Page {page} of {pages}</span>
                <Button kind="line" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older</Button>
              </nav>
            )}
          </>
        ) : (
          <Empty title="Nothing here yet" action={<Button to="/problemset">Find a problem</Button>}>Each answer you submit is kept here with its code and result.</Empty>
        )}
      </Loaded>
      {open && <SubmissionDialog id={open} onClose={() => setOpen(null)} />}
    </div>
  );
};
