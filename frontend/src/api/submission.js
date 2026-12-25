import { getData } from "./client";

export const submitProblem = ({ code, language, problemId }) =>
  getData("/submission", { method: "POST", body: { code, language, problem: problemId } });
export const runOnSamples = ({ code, language, problemId }) =>
  getData("/submission/run", { method: "POST", body: { code, language, problem: problemId } });
export const runPlaygroundCode = ({ code, language, stdin }) =>
  getData("/submission/playground", { method: "POST", body: { code, language, input: stdin } });

export const getSubmission = (id) => getData(`/submission/${id}`);
export const getSubmissions = (filters) => {
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
  return getData(`/submission?${query}`);
};

