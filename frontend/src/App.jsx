import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Shell } from "./components/Shell";
import { Toaster } from "./components/Toast";
import { Loading } from "./components/ui";
import { HomePage } from "./features/home/HomePage";
import { RequireUser, VisitorOnly } from "./features/auth/guards";
import { CrashPage, NotFoundPage } from "./features/system/pages";

// Each page loads its own code, so the home page doesn't pay for the editor.
const page = (load, name) => async () => ({ Component: (await load())[name] });

const auth = () => import("./features/auth/AuthPages");
const playground = () => import("./features/playground/PlaygroundPage");
const problem = () => import("./features/problems/ProblemPage");

const routes = [
  {
    element: <Shell />,
    errorElement: <CrashPage />,
    HydrateFallback: Loading,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/contests", lazy: page(() => import("./features/contest/ContestsPage"), "ContestsPage") },
      { path: "/contests/:contestId", lazy: page(() => import("./features/contest/ContestPage"), "ContestPage") },
      { path: "/contests/:contestId/problems/:problemId", lazy: page(problem, "ProblemPage") },
      { path: "/problemset", lazy: page(() => import("./features/problems/ProblemSetPage"), "ProblemSetPage") },
      { path: "/problems/:problemId", lazy: page(problem, "ProblemPage") },
      { path: "/leaderboard", lazy: page(() => import("./features/leaderboard/LeaderboardPage"), "LeaderboardPage") },
      { path: "/u/:username", lazy: page(() => import("./features/profile/ProfilePage"), "ProfilePage") },
      { path: "/playground", lazy: page(playground, "PlaygroundPage") },
      { path: "/playground/share/:shareId", lazy: page(playground, "PlaygroundPage") },
      {
        element: <VisitorOnly />,
        children: [
          { path: "/login", lazy: page(auth, "LoginPage") },
          { path: "/register", lazy: page(auth, "RegisterPage") },
        ],
      },
      {
        element: <RequireUser />,
        children: [
          { path: "/overview", lazy: page(() => import("./features/profile/OverviewPage"), "OverviewPage") },
          { path: "/submissions", lazy: page(() => import("./features/submissions/SubmissionsPage"), "SubmissionsPage") },
          { path: "/snippets", lazy: page(() => import("./features/playground/SnippetsPage"), "SnippetsPage") },
          { path: "/settings", lazy: page(() => import("./features/auth/SettingsPage"), "SettingsPage") },
        ],
      },
      {
        element: <RequireUser role="setter" />,
        children: [{ path: "/host-contest", lazy: page(() => import("./features/hosting/HostContestPage"), "HostContestPage") }],
      },
      {
        element: <RequireUser role="admin" />,
        children: [{ path: "/admin", lazy: page(() => import("./features/admin/AdminPage"), "AdminPage") }],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

const router = createBrowserRouter(routes);

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  );
}
