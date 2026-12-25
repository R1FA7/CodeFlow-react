import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getStandings } from "../../api/contest";
import { Balloon } from "../../components/Balloon";
import { Empty, Loaded } from "../../components/ui";
import { useCurrentUser } from "../../hooks/useCurrentUser";

const Cell = ({ cell, title }) => {
  if (!cell) return <td className="cell" />;
  const { solvedAt, wrong, first } = cell;
  if (solvedAt === null) {
    return <td className="cell cell-tried" title={`${title}: not solved`}><small>{wrong} {wrong === 1 ? "try" : "tries"}</small></td>;
  }
  return (
    <td className={`cell cell-solved ${first ? "cell-first" : ""}`} title={`${title}: solved at minute ${solvedAt}${first ? ", first to solve it" : ""}`}>
      <b>{solvedAt}</b>{wrong > 0 && <small>+{wrong}</small>}
    </td>
  );
};

export const Standings = ({ contestId, live }) => {
  const { data: user } = useCurrentUser();
  const query = useQuery({
    queryKey: ["standings", contestId],
    queryFn: () => getStandings(contestId),
    refetchInterval: live ? 15_000 : false,
  });
  return (
    <Loaded query={query}>
      {({ problems, rows }) => rows.length ? (
        <>
          <div className="table-scroll">
            <table className="standings">
              <thead>
                <tr>
                  <th scope="col">Rank</th><th scope="col">Name</th><th scope="col" className="num">Solved</th><th scope="col" className="num">Time</th>
                  {problems.map((p) => <th key={p._id} scope="col" className="cell"><Balloon letter={p.id} size={24} title={`Problem ${p.id}, ${p.title}`} /></th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.username} className={r.username === user?.username ? "is-me" : ""}>
                    <td>{r.rank}</td>
                    <th scope="row"><Link to={`/u/${r.username}`}>{r.name}</Link></th>
                    <td className="num">{r.solved}</td><td className="num">{r.penalty}</td>
                    {problems.map((p) => <Cell key={p._id} cell={r.cells[p._id]} title={p.title} />)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted table-note">
            Each box shows the minute it was solved and the wrong tries before it. A ringed box was the first to solve that problem.
            {live && " Updates by itself every 15 seconds."}
          </p>
        </>
      ) : <Empty title="Nobody is on the board yet">{live ? "The first submission starts it." : "No one submitted during this contest."}</Empty>}
    </Loaded>
  );
};
