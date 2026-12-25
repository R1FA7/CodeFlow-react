import { getData, withOffset } from "./client";

export const getLeaderboard = () => getData("/users/leaderboard");
export const getProfile = (username) => getData(withOffset(`/users/profile/${encodeURIComponent(username)}`));
