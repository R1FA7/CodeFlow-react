import { useQueries, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getCurrentContests, getUpcomingContests } from "../../api/contest";
import { getProblems } from "../../api/problems";
import { Balloon } from "../../components/Balloon";
import { Countdown } from "../../components/Countdown";
import { Seo } from "../../components/Seo";
import { Button } from "../../components/ui";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { formatDateTime, formatDuration, plural } from "../../lib/format";

const PLACEHOLDERS = [4, 7, 2, 5, 1].map((solvedBy, i) => ({ id: "ABCDE"[i], solvedBy }));

/** The latest round, drawn as balloons: the more people solved a problem, the higher it floats. */
const BalloonChart = () => {
  const { data = [] } = useQuery({ queryKey: ["problems"], queryFn: getProblems });
  const latest = data.filter((p) => p.round === data[0]?.round).slice(0, 6);
  const real = latest.length > 1;
  const shown = real ? latest : PLACEHOLDERS;
  const most = Math.max(1, ...shown.map((p) => p.solvedBy));

  return (
    <figure className="chart">
      <div className="chart-sky">
        {shown.map((p, i) => {
          const lift = Math.round(30 + (p.solvedBy / most) * 120);
          const balloon = (
            <>
              <Balloon letter={p.id} size={58} string={lift} />
              {real && <span className="chart-count">{p.solvedBy}</span>}
            </>
          );
          return real ? (
            <Link key={p._id} to={`/problems/${p._id}`} className="chart-balloon" style={{ "--i": i }}
              aria-label={`${p.title}, solved by ${plural(p.solvedBy, "person", "people")}`} title={p.title}>
              {balloon}
            </Link>
          ) : (
            <span key={p.id} className="chart-balloon" style={{ "--i": i }}>{balloon}</span>
          );
        })}
      </div>
      <figcaption>
        {real
          ? `Round ${latest[0].round}. Each balloon floats as high as the number of people who solved that problem.`
          : "Every problem has a balloon. Solve it and the balloon is yours."}
      </figcaption>
    </figure>
  );
};

const NextContest = () => {
  const [live, upcoming] = useQueries({
    queries: [
      { queryKey: ["contests", "live"], queryFn: getCurrentContests },
      { queryKey: ["contests", "upcoming"], queryFn: getUpcomingContests },
    ],
  });
  const now = live.data?.[0];
  const contest = now || upcoming.data?.[0];
  if (!contest) return null;
  const end = new Date(contest.contestDate).getTime() + contest.duration;
  return (
    <section className={`next-contest ${now ? "is-live" : ""}`}>
      <div>
        <h2>{contest.contestName}</h2>
        <p>
          {now ? `Running now with ${plural(contest.problemCount, "problem")}` : formatDateTime(contest.contestDate)}
          {`, ${formatDuration(contest.duration)}`}
        </p>
      </div>
      <p className="next-contest-clock">
        <span>{now ? "Ends in" : "Starts in"}</span>
        <Countdown to={now ? end : contest.contestDate} onDone={() => { live.refetch(); upcoming.refetch(); }} />
      </p>
      <Button to={`/contests/${contest.id}`}>{now ? "Enter contest" : "See details"}</Button>
    </section>
  );
};

const EXAMPLE = [
  { rank: 1, name: "Nusrat", solved: 3, time: 96, cells: { A: ["12"], B: ["31", "+1"], C: ["33"] } },
  { rank: 2, name: "Rafi", solved: 2, time: 58, cells: { A: ["9"], B: ["49"], C: [null, "3 tries"] } },
  { rank: 3, name: "Mehedi", solved: 1, time: 44, cells: { A: ["24", "+1"], B: [null, "1 try"], C: [] } },
];

const Scoring = () => (
  <section className="home-section scoring">
    <div>
      <h2>How a round is scored</h2>
      <p>The person with the most balloons wins. When two people have the same number, the lower time wins.</p>
      <p>
        Your time is the minute you solved each problem, added up. Each wrong answer before that adds 20 minutes.
        A compile error costs nothing.
      </p>
      <p>
        In a rated round, each solved problem gives you 50 points and each wrong try takes 5. At 100 points you can
        host a contest of your own.
      </p>
    </div>
    <div className="table-scroll">
      <table className="standings">
        <caption>An example with three people</caption>
        <thead>
          <tr>
            <th scope="col">Rank</th><th scope="col">Name</th><th scope="col" className="num">Solved</th><th scope="col" className="num">Time</th>
            {["A", "B", "C"].map((l) => <th key={l} scope="col" className="cell"><Balloon letter={l} size={24} title={`Problem ${l}`} /></th>)}
          </tr>
        </thead>
        <tbody>
          {EXAMPLE.map((r) => (
            <tr key={r.name}>
              <td>{r.rank}</td><th scope="row">{r.name}</th><td className="num">{r.solved}</td><td className="num">{r.time}</td>
              {Object.entries(r.cells).map(([l, [minute, note]]) => (
                <td key={l} className={`cell ${minute ? "cell-solved" : note ? "cell-tried" : ""}`}>
                  {minute && <b>{minute}</b>}{note && <small>{note}</small>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

export const HomePage = () => {
  const { data: user } = useCurrentUser();
  return (
    <>
      <Seo />
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org", "@type": "WebApplication", name: "CodeFlow",
          applicationCategory: "EducationalApplication", operatingSystem: "Any",
          description: "Programming problems and timed contests, judged in the browser.",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        })}
      </script>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-text">
            <h1>Solve it. Get the balloon.</h1>
            <p>
              Write your answer in the browser in C++, Python, Java or JavaScript. CodeFlow runs it against hidden tests
              and tells you in seconds whether it holds up.
            </p>
            <div className="hero-actions">
              <Button to="/problemset">Solve a problem</Button>
              {user
                ? <Button to="/overview" kind="line">Your overview</Button>
                : <Button to="/register" kind="line">Create a free account</Button>}
            </div>
          </div>
          <BalloonChart />
        </div>
      </section>
      <div className="page home">
        <NextContest />
        <Scoring />
        <section className="home-section home-links">
          <div>
            <h2>Try something first</h2>
            <p>The playground runs any program with your own input. No account needed.</p>
            <Link to="/playground">Open the playground</Link>
          </div>
          <div>
            <h2>Set the problems</h2>
            <p>Write your own round, upload its tests and send it in. An admin picks the date.</p>
            <Link to="/host-contest">Host a contest</Link>
          </div>
        </section>
      </div>
      <footer className="footer">
        <p>CodeFlow, a place to practise for programming contests.</p>
        <nav aria-label="Footer"><Link to="/contests">Contests</Link><Link to="/problemset">Problems</Link><Link to="/leaderboard">Leaderboard</Link></nav>
      </footer>
    </>
  );
};
