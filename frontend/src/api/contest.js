import { getData, request } from "./client";

export const getContest = (id) => getData(`/contests/${id}`);
export const getStandings = (id) => getData(`/contests/${id}/standings`);
export const getPastContests = () => getData("/contests/pastContests");
export const getCurrentContests = () => getData("/contests/currentContest");
export const getUpcomingContests = () => getData("/contests/upcomingContests");
export const getMyContests = () => getData("/contests/mine");
export const createContest = (contest) => request("/contests", { method: "POST", body: contest });
