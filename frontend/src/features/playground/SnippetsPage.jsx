import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { deleteSharedCode, getMySharedCodes } from "../../api/codeShare";
import { Seo } from "../../components/Seo";
import { Button, Empty, Loaded, PageHead } from "../../components/ui";
import { formatDate, plural } from "../../lib/format";
import { languageLabel } from "../../lib/languages";
import { toast } from "../../lib/toast";

export const SnippetsPage = () => {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["snippets"], queryFn: getMySharedCodes, staleTime: 0 });
  const remove = useMutation({
    mutationFn: deleteSharedCode,
    onSuccess: ({ message }) => {
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
      toast.good(message);
    },
    onError: toast.bad,
  });
  const copy = (id) =>
    navigator.clipboard.writeText(`${window.location.origin}/playground/share/${id}`).then(() => toast.good("Link copied"), () => toast.bad("Your browser blocked copying"));

  return (
    <div className="page page-narrow">
      <Seo title="Your shared code" noindex />
      <PageHead title="Shared code" action={<Button kind="line" to="/playground">Open the playground</Button>}>Code you shared by link from the playground.</PageHead>
      <Loaded query={query}>
        {(items) => items.length ? (
          <ul className="contest-list">
            {items.map((s) => (
              <li key={s.shareId}>
                <div>
                  <h2><Link to={`/playground/share/${s.shareId}`}>{s.description || "Untitled"}</Link></h2>
                  <p>{languageLabel(s.language)}, {formatDate(s.createdAt)}, {plural(s.views, "view")}</p>
                </div>
                <span className="row-buttons">
                  <Button kind="line" onClick={() => copy(s.shareId)}>Copy link</Button>
                  <Button kind="quiet" busy={remove.isPending && remove.variables === s.shareId}
                    onClick={() => window.confirm("Delete this shared code? Its link stops working.") && remove.mutate(s.shareId)}>Delete</Button>
                </span>
              </li>
            ))}
          </ul>
        ) : <Empty title="You haven't shared any code" action={<Button to="/playground">Open the playground</Button>}>Write something in the playground and press Share.</Empty>}
      </Loaded>
    </div>
  );
};
