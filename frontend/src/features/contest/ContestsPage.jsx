import { useQueries } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { getCurrentContests, getPastContests, getUpcomingContests } from "../../api/contest";
import { Countdown } from "../../components/Countdown";
import { Seo } from "../../components/Seo";
import { Button, Empty, Loaded, PageHead, Tabs } from "../../components/ui";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { downloadEvent } from "../../lib/calendar";
import { formatDateTime, formatDuration, plural } from "../../lib/format";

const setterName = (c) => c.setter && <>by <Link to={`/u/${c.setter.username}`}>{c.setter.name}</Link></>;

const Live = ({ contests, refresh }) => (
  <div className="live-list">
    {contests.map((c) => (
      <section key={c.id} className="live-card">
        <div>
          <h2>{c.contestName}</h2>
          <p>{plural(c.problemCount, "problem")}, {c.participants ? `${plural(c.participants, "person has", "people have")} submitted so far` : "nobody has submitted yet"} {setterName(c)}</p>
        </div>
        <p className="next-contest-clock"><span>Ends in</span><Countdown to={new Date(c.contestDate).getTime() + c.duration} onDone={refresh} /></p>
        <Button to={`/contests/${c.id}`}>Enter contest</Button>
      </section>
    ))}
  </div>
);

const Upcoming = ({ contests, refresh }) => (
  <ul className="contest-list">
    {contests.map((c) => (
      <li key={c.id}>
        <div>
          <h2><Link to={`/contests/${c.id}`}>{c.contestName}</Link></h2>
          <p>{formatDateTime(c.contestDate)}, {formatDuration(c.duration)}, {plural(c.problemCount, "problem")} {setterName(c)}</p>
        </div>
        <p className="next-contest-clock"><span>Starts in</span><Countdown to={c.contestDate} onDone={refresh} /></p>
        <Button kind="line" onClick={() => downloadEvent({ id: c.id, title: c.contestName, start: c.contestDate, durationMs: c.duration })}>Add to calendar</Button>
      </li>
    ))}
  </ul>
);

const Past = ({ contests }) => (
  <table className="rows">
    <thead><tr><th scope="col">Contest</th><th scope="col" className="hide-sm">Set by</th><th scope="col">Date</th><th scope="col" className="num">People</th><th scope="col" className="hide-sm" /></tr></thead>
    <tbody>
      {contests.map((c) => (
        <tr key={c.id}>
          <th scope="row"><Link className="row-link" to={`/contests/${c.id}`}>{c.contestName}</Link><span className="row-note">{plural(c.problemCount, "problem")}, {formatDuration(c.duration)}</span></th>
          <td className="hide-sm">{c.setter ? <Link to={`/u/${c.setter.username}`}>{c.setter.name}</Link> : "Unknown"}</td>
          <td>{formatDateTime(c.contestDate)}</td>
          <td className="num">{c.participants}</td>
          <td className="hide-sm nowrap"><Link to={`/contests/${c.id}?tab=standings`}>Standings</Link></td>
        </tr>
      ))}
    </tbody>
  </table>
);

const EMPTY = {
  live: ["No contest is running", "Check the upcoming ones, or practise on problems from past rounds."],
  upcoming: ["No contest is planned yet", "New rounds show up here once an admin sets their date."],
  past: ["No contest has finished yet", "Finished rounds keep their standings here."],
};

export const ContestsPage = () => {
  const { data: user } = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const [live, upcoming, past] = useQueries({
    queries: [
      { queryKey: ["contests", "live"], queryFn: getCurrentContests },
      { queryKey: ["contests", "upcoming"], queryFn: getUpcomingContests },
      { queryKey: ["contests", "past"], queryFn: getPastContests },
    ],
  });
  const queries = { live, upcoming, past };
  const refresh = () => Object.values(queries).forEach((q) => q.refetch());

  // Opens on whatever is most useful now, until someone picks a tab.
  const best = live.data?.length ? "live" : upcoming.data?.length ? "upcoming" : "past";
  const tab = queries[params.get("tab")] ? params.get("tab") : best;
  const waiting = !params.get("tab") && (live.isPending || upcoming.isPending);
  const List = { live: Live, upcoming: Upcoming, past: Past }[tab];

  return (
    <div className="page">
      <Seo title="Contests" description="Timed programming contests on CodeFlow. See what is running, what comes next and the standings of past rounds." />
      <PageHead title="Contests" action={user?.setter && <Button kind="line" to="/host-contest">Host a contest</Button>}>
        Times are shown in your own time zone.
      </PageHead>
      <Tabs label="Contests" value={tab} onChange={(id) => setParams({ tab: id }, { replace: true })}
        tabs={[
          { id: "live", label: "Live", count: live.data?.length },
          { id: "upcoming", label: "Upcoming", count: upcoming.data?.length },
          { id: "past", label: "Past", count: past.data?.length },
        ]} />
      <Loaded query={waiting ? { isPending: true } : queries[tab]}>
        {(contests) => contests.length
          ? <List contests={contests} refresh={refresh} />
          : <Empty title={EMPTY[tab][0]} action={<Button kind="line" to="/problemset">Practise on past problems</Button>}>{EMPTY[tab][1]}</Empty>}
      </Loaded>
    </div>
  );
};
