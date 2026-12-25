import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { getContest } from "../../api/contest";
import { ProblemBalloon } from "../../components/Balloon";
import { Countdown } from "../../components/Countdown";
import { Seo } from "../../components/Seo";
import { Button, Empty, Loaded, Tabs } from "../../components/ui";
import { downloadEvent } from "../../lib/calendar";
import { formatDateTime, formatDuration } from "../../lib/format";
import { Standings } from "./Standings";

const Clock = ({ contest, refetch }) => {
  const start = new Date(contest.contestDate).getTime();
  // Corrects for a computer whose clock is wrong.
  const drift = Date.now() - new Date(contest.serverTime).getTime();
  const shift = Math.abs(drift) > 5000 ? drift : 0;
  if (contest.state === "upcoming") return <p className="next-contest-clock"><span>Starts in</span><Countdown key="start" to={start + shift} onDone={() => setTimeout(refetch, 800)} /></p>;
  if (contest.state === "live") return <p className="next-contest-clock"><span>Ends in</span><Countdown key="end" to={start + contest.duration + shift} onDone={() => setTimeout(refetch, 800)} /></p>;
  return null;
};

const Problems = ({ contest }) => {
  if (!contest.problems.length) {
    return (
      <Empty title={contest.state === "upcoming" ? "Problems open when the contest starts" : "This contest has no problems"}
        action={contest.state === "upcoming" && (
          <Button kind="line" onClick={() => downloadEvent({ id: contest.id, title: contest.contestName, start: contest.contestDate, durationMs: contest.duration })}>Add to calendar</Button>
        )}>
        {contest.state === "upcoming" && "Stay on this page and they appear by themselves."}
      </Empty>
    );
  }
  const base = contest.state === "live" ? `/contests/${contest.id}/problems` : "/problems";
  return (
    <ul className="problem-list">
      {contest.problems.map((p) => (
        <li key={p._id}>
          <ProblemBalloon letter={p.id} progress={p.progress} size={36} />
          <Link to={`${base}/${p._id}`} className="row-link">{p.title}</Link>
          <span className="muted">{p.progress === "solved" ? "Solved" : p.progress === "tried" ? "Tried" : ""}</span>
        </li>
      ))}
    </ul>
  );
};

const STATE_TEXT = { upcoming: "Starts", live: "Started", past: "Ran", pending: "Waiting for an admin to pick a date" };

export const ContestPage = () => {
  const { contestId } = useParams();
  const [params, setParams] = useSearchParams();
  const query = useQuery({ queryKey: ["contest", contestId], queryFn: () => getContest(contestId) });
  return (
    <div className="page">
      <Loaded query={query}>
        {(contest) => {
          const open = ["live", "past"].includes(contest.state);
          const tab = open && params.get("tab") === "standings" ? "standings" : "problems";
          return (
            <>
              <Seo title={contest.contestName} description={`${contest.contestName} on CodeFlow: ${contest.problemCount} problems in ${formatDuration(contest.duration)}. See the problems and the standings.`} />
              <header className="page-head">
                <div>
                  <h1>{contest.contestName}</h1>
                  <p>
                    {STATE_TEXT[contest.state]} {contest.contestDate && formatDateTime(contest.contestDate)}, {formatDuration(contest.duration)}
                    {contest.setter && <>, set by <Link to={`/u/${contest.setter.username}`}>{contest.setter.name}</Link></>}
                  </p>
                </div>
                <Clock contest={contest} refetch={query.refetch} />
              </header>
              {open && (
                <Tabs label="Contest" value={tab} onChange={(id) => setParams(id === "standings" ? { tab: id } : {}, { replace: true })}
                  tabs={[{ id: "problems", label: "Problems" }, { id: "standings", label: "Standings" }]} />
              )}
              {tab === "standings" ? <Standings contestId={contestId} live={contest.state === "live"} /> : <Problems contest={contest} />}
            </>
          );
        }}
      </Loaded>
    </div>
  );
};
