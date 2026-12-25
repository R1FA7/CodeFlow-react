import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getLeaderboard } from "../../api/users";
import { Seo } from "../../components/Seo";
import { Button, Empty, Loaded, PageHead } from "../../components/ui";
import { useCurrentUser } from "../../hooks/useCurrentUser";

export const LeaderboardPage = () => {
  const { data: user } = useCurrentUser();
  const query = useQuery({ queryKey: ["leaderboard"], queryFn: getLeaderboard });
  return (
    <div className="page page-narrow">
      <Seo title="Leaderboard" description="The highest rated people on CodeFlow, from every finished contest." />
      <PageHead title="Leaderboard">Points from every finished contest, added up.</PageHead>
      <Loaded query={query}>
        {(rows) => rows.length ? (
          <table className="rows">
            <thead><tr><th scope="col">Rank</th><th scope="col">Name</th><th scope="col" className="num">Rating</th><th scope="col" className="num">Solved</th><th scope="col" className="num">Contests</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.username} className={r.username === user?.username ? "is-me" : ""}>
                  <td className={r.rank <= 3 ? "rank-top" : ""}>{r.rank}</td>
                  <th scope="row"><Link className="row-link" to={`/u/${r.username}`}>{r.name}</Link><span className="row-note">{r.username}</span></th>
                  <td className="num"><b>{r.rating}</b></td><td className="num">{r.solved}</td><td className="num">{r.contests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty title="Nobody is rated yet" action={<Button to="/contests">See contests</Button>}>Ratings appear when the first contest ends.</Empty>}
      </Loaded>
    </div>
  );
};
