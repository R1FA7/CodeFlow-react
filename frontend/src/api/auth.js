import { getData, request, withOffset } from "./client";

export const registerUser = (form) => request("/auth/register", { method: "POST", body: form });
export const loginUser = (form) => request("/auth/login", { method: "POST", body: form });
export const logoutUser = () => request("/auth/logout", { method: "POST" });
export const updateUser = (form) => request("/auth/me", { method: "POST", body: form });
export const getOverview = () => getData(withOffset("/auth/overview"));

/** Resolves to null for a visitor, because being logged out is not an error. */
export const getMe = async () => {
  try {
    return await getData("/auth");
  } catch (err) {
    if (err.status === 401) return null;
    throw err;
  }
};
