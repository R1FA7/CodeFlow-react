import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getProblems } from "../../api/problems";
import { ProblemBalloon } from "../../components/Balloon";
import { Seo } from "../../components/Seo";
import { Button, Empty, Loaded, PageHead } from "../../components/ui";
import { useCurrentUser } from "../../hooks/useCurrentUser";

const LEVELS = ["Beginner", "Intermediate", "Expert"];
const SORTS = {
  newest: ["Newest first", () => 0],
  easiest: ["Most solved first", (a, b) => b.solvedBy - a.solvedBy],
  hardest: ["Least solved first", (a, b) => a.solvedBy - b.solvedBy],
};

const Problems = ({ problems, user }) => {
  const navigate = useNavigate();
  // The filters live in the address, so a filtered list can be shared or bookmarked.
  const [params, setParams] = useSearchParams();
  const get = (name) => params.get(name) || "";
  const set = (name, value) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    }, { replace: true });

  const [q, level, tag, progress] = [get("q").toLowerCase(), get("level"), get("topic"), get("status")];
  const sort = SORTS[get("sort")] ? get("sort") : "newest";
  const tags = [...new Set(problems.flatMap((p) => p.tags))].sort();

  const shown = problems
    .filter((p) => !q || `${p.title} ${p.round}${p.id}`.toLowerCase().includes(q))
    .filter((p) => !level || p.level === level)
    .filter((p) => !tag || p.tags.includes(tag))
    .filter((p) => !progress || (progress === "todo" ? p.progress !== "solved" : p.progress === progress))
    .toSorted(SORTS[sort][1]);

  const pickRandom = () => {
    const open = shown.filter((p) => p.progress !== "solved");
    const pool = open.length ? open : shown;
    navigate(`/problems/${pool[Math.floor(Math.random() * pool.length)]._id}`);
  };

  return (
    <>
      <div className="filters">
        <input type="search" className="input" placeholder="Search by name or number" aria-label="Search problems"
          value={get("q")} onChange={(e) => set("q", e.target.value)} />
        <select className="input" aria-label="Level" value={level} onChange={(e) => set("level", e.target.value)}>
          <option value="">Every level</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        {tags.length > 0 && (
          <select className="input" aria-label="Topic" value={tag} onChange={(e) => set("topic", e.target.value)}>
            <option value="">Every topic</option>
            {tags.map((t) => <option key={t}>{t}</option>)}
          </select>
        )}
        {user && (
          <select className="input" aria-label="Your progress" value={progress} onChange={(e) => set("status", e.target.value)}>
            <option value="">Solved or not</option>
            <option value="todo">Not solved yet</option>
            <option value="tried">Tried, not solved</option>
            <option value="solved">Solved</option>
          </select>
        )}
        <select className="input" aria-label="Order" value={sort} onChange={(e) => set("sort", e.target.value)}>
          {Object.entries(SORTS).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <Button kind="line" disabled={!shown.length} onClick={pickRandom}>Pick one for me</Button>
      </div>

      {shown.length ? (
        <table className="rows">
          <thead>
            <tr><th scope="col" colSpan={2}>Problem</th><th scope="col" className="hide-sm">Topics</th><th scope="col">Level</th><th scope="col" className="num">Solved by</th></tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p._id}>
                <td className="rows-balloon"><ProblemBalloon letter={p.id} progress={p.progress} /></td>
                <th scope="row">
                  <Link to={`/problems/${p._id}`} className="row-link">{p.title}</Link>
                  <span className="row-note">Round {p.round}{p.rating > 0 && `, rated ${p.rating}`}</span>
                </th>
                <td className="hide-sm"><span className="tags">{p.tags.map((t) => <span key={t} className="tag">{t}</span>)}</span></td>
                <td>{p.level}</td>
                <td className="num">{p.solvedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty title="No problem matches these filters" action={<Button kind="line" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
      )}
    </>
  );
};

export const ProblemSetPage = () => {
  const { data: user } = useCurrentUser();
  const query = useQuery({ queryKey: ["problems"], queryFn: getProblems });
  const solved = query.data?.filter((p) => p.progress === "solved").length;
  return (
    <div className="page">
      <Seo title="Problems" description="Programming problems from past CodeFlow contests, sorted by level and topic. Solve them in C++, Python, Java or JavaScript." />
      <PageHead title="Problems">
        {user && query.data?.length
          ? `You have ${solved} of ${query.data.length} balloons.`
          : "Every problem from past contests, open for practice."}
      </PageHead>
      <Loaded query={query}>
        {(problems) => problems.length
          ? <Problems problems={problems} user={user} />
          : <Empty title="No problems yet" action={<Button to="/contests" kind="line">See contests</Button>}>A contest's problems move here when it ends.</Empty>}
      </Loaded>
    </div>
  );
};
