import { useQuery } from "@tanstack/react-query";
import { getMe } from "../api/auth";

/** `data` is the account, or null for a visitor. */
export const useCurrentUser = () =>
  useQuery({ queryKey: ["currentUser"], queryFn: getMe, staleTime: 5 * 60 * 1000 });
