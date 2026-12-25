import { getData, request } from "./client";

export const getUnpublishedContests = () => getData("/admin");
export const acceptContest = ({ id, date }) => request(`/admin/${id}`, { method: "POST", body: { date } });
export const rejectContest = (id) => request(`/admin/${id}`, { method: "DELETE" });
export const searchPeople = (q) => getData(`/admin/users?q=${encodeURIComponent(q)}`);
export const setSetter = ({ id, setter }) => request(`/admin/users/${id}`, { method: "PATCH", body: { setter } });
