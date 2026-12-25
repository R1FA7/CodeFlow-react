import { Empty } from "../../components/ui";
import { languageLabel } from "../../lib/languages";
import { Activity } from "./Activity";
import { RatingChart } from "./RatingChart";

const Fact = ({ label, value }) => <div><dt>{label}</dt><dd>{value}</dd></div>;

export const ProfileView = ({ profile }) => {
  const { overview, ratingHistory, activity, languages } = profile;
  return (
    <>
      <dl className="facts">
        <Fact label="Rating" value={overview.rating} />
        <Fact label="Best rating" value={overview.peak} />
        <Fact label="Problems solved" value={overview.solvedProblemsCount} />
        <Fact label="Contests" value={overview.contestCount} />
        {languages.length > 0 && <Fact label="Solves in" value={[...new Set(languages.map(languageLabel))].join(", ")} />}
      </dl>
      <section className="block">
        <h2>Rating</h2>
        {ratingHistory.length ? <RatingChart history={ratingHistory} /> : <Empty title="Not rated yet">The first contest with a submission starts this chart.</Empty>}
      </section>
      <section className="block">
        <h2>Activity</h2>
        <Activity activity={activity} />
      </section>
    </>
  );
};
