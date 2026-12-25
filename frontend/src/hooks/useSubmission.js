import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getSubmission, submitProblem } from "../api/submission";
import { isPending } from "../lib/verdict";
import { toast } from "../lib/toast";

/** Sends an answer and follows it until the judge is finished. */
export const useSubmission = (problemId) => {
  const queryClient = useQueryClient();
  const [id, setId] = useState(null);

  const send = useMutation({
    mutationFn: submitProblem,
    onSuccess: (submission) => setId(submission._id),
    onError: toast.bad,
  });

  const { data } = useQuery({
    queryKey: ["submission", id],
    queryFn: () => getSubmission(id),
    enabled: !!id,
    refetchInterval: (query) => (!query.state.data || isPending(query.state.data) ? 700 : false),
  });

  const submission = id ? data || { _id: id, status: "queued" } : null;
  const done = !!data && !isPending(data);

  useEffect(() => {
    if (!done) return;
    for (const queryKey of [["problem", problemId], ["problems"], ["submissions"], ["contest"], ["standings"], ["overview"]]) {
      queryClient.invalidateQueries({ queryKey });
    }
  }, [done, id, problemId, queryClient]);

  return { submission, judging: send.isPending || (!!id && !done), submit: send.mutate, clear: () => setId(null) };
};
