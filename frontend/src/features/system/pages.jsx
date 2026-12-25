import { useRouteError } from "react-router-dom";
import { Balloon } from "../../components/Balloon";
import { Seo } from "../../components/Seo";
import { Button } from "../../components/ui";

const Page = ({ title, children, letter, action }) => (
  <div className="page notice">
    <Balloon letter={letter} size={72} string={40} state="none" />
    <h1>{title}</h1>
    <p>{children}</p>
    {action}
  </div>
);

export const NotFoundPage = () => (
  <>
    <Seo title="Page not found" noindex />
    <Page title="Nothing at this address" letter="?" action={<Button to="/problemset">Browse problems</Button>}>
      The link may be old, or a letter may be missing from it.
    </Page>
  </>
);

export const NoAccessPage = ({ role, user }) => (
  <>
    <Seo title="No access" noindex />
    {role === "setter" ? (
      <Page title="Hosting opens at a rating of 100" letter="H" action={<Button to="/contests">See contests</Button>}>
        You are at {user.rating}. Solving two problems in a rated contest is enough to get there.
      </Page>
    ) : (
      <Page title="This page is for admins" letter="A" action={<Button to="/overview">Go to your overview</Button>}>
        Your account doesn't have admin access.
      </Page>
    )}
  </>
);

export const CrashPage = () => {
  const error = useRouteError();
  // A new release removes the old page files that an open tab still asks for.
  const outdated = /dynamically imported module|Importing a module script/i.test(error?.message || "");
  return (
    <main className="shell-main">
      <Page
        title={outdated ? "CodeFlow was updated" : "This page stopped working"}
        letter="!"
        action={<Button onClick={() => window.location.reload()}>Reload the page</Button>}
      >
        {outdated ? "Reload to get the new version." : "Reloading usually fixes it. Your code drafts are saved on this device."}
      </Page>
    </main>
  );
};
