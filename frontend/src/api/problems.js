import { getData } from "./client";

export const getProblems = () => getData("/problems");
export const getProblem = (id) => getData(`/problems/${id}`);
