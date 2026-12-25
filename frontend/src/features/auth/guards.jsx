import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadError, Loading } from "../../components/ui";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { NoAccessPage } from "../system/pages";

/** Only ever a path on this site, so a crafted link can't send someone elsewhere after login. */
export const safeNext = (value) =>
  typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : "/overview";

export const RequireUser = ({ role }) => {
  const { data: user, isPending, isError, error, refetch } = useCurrentUser();
  const { pathname, search } = useLocation();
  if (isPending) return <Loading />;
  if (isError) return <LoadError error={error} retry={refetch} />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  if (role && !user[role]) return <NoAccessPage role={role} user={user} />;
  return <Outlet />;
};

export const VisitorOnly = () => {
  const { data: user, isPending } = useCurrentUser();
  const { search } = useLocation();
  if (isPending) return <Loading />;
  if (user) return <Navigate to={safeNext(new URLSearchParams(search).get("next"))} replace />;
  return <Outlet />;
};
