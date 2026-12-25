import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getOverview } from "../../api/auth";
import { getProblems } from "../../api/problems";
import { ProblemBalloon } from "../../components/Balloon";
import { Seo } from "../../components/Seo";
import { Button, Loaded, PageHead } from "../../components/ui";
import { ProfileView } from "./ProfileView";

/** Unfinished problems first, then the ones most people manage. */
const nextUp = (problems) =>
  problems
    .filter((p) => p.progress !== "solved")
    .toSorted((a, b) => (b.progress === "tried") - (a.progress === "tried") || b.solvedBy - a.solvedBy)
    .slice(0, 4);

const NextUp = () => {
  const { data } = useQuery({ queryKey: ["problems"], queryFn: getProblems });
  const next = nextUp(data || []);
  if (!next.length) return null;
  return (
    <section className="block">
      <h2>Try next</h2>
      <ul className="problem-list">
        {next.map((p) => (
          <li key={p._id}>
            <ProblemBalloon letter={p.id} progress={p.progress} size={32} />
            <Link className="row-link" to={`/problems/${p._id}`}>{p.title}</Link>
            <span className="muted">{p.progress === "tried" ? "You started this one" : p.level}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const OverviewPage = () => {
  const query = useQuery({ queryKey: ["overview"], queryFn: getOverview });
  return (
    <div className="page">
      <Seo title="Overview" noindex />
      <Loaded query={query}>
        {(profile) => (
          <>
            <PageHead title={profile.name} action={<Button kind="line" to={`/u/${profile.username}`}>Public profile</Button>} />
            <NextUp />
            <ProfileView profile={profile} />
          </>
        )}
      </Loaded>
    </div>
  );
};
