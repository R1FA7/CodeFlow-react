import { useEffect, useRef } from "react";
import { formatDate, plural } from "../../lib/format";

const DAY = 24 * 60 * 60 * 1000;
const WEEKS = 53;
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const level = (n) => (n === 0 ? 0 : n < 2 ? 1 : n < 5 ? 2 : n < 10 ? 3 : 4);

/** The last year of submissions, one square for each day and one column for each week. */
export const Activity = ({ activity }) => {
  const scroller = useRef(null);
  // Recent weeks are on the right, so a narrow screen starts there.
  useEffect(() => { scroller.current.scrollLeft = scroller.current.scrollWidth; }, []);

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const first = new Date(today.getTime() - ((WEEKS - 1) * 7 + today.getDay()) * DAY);
  const days = [];
  for (let d = first; d <= today; d = new Date(d.getTime() + DAY)) days.push({ date: d, count: activity[key(d)] || 0 });
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const activeDays = days.filter((d) => d.count).length;

  return (
    <div>
      <p className="muted">{total ? `${plural(total, "submission")} on ${plural(activeDays, "day")} in the last year` : "No submissions in the last year"}</p>
      <div className="table-scroll" ref={scroller}>
        <div className="activity" role="img" aria-label={`${plural(total, "submission")} on ${plural(activeDays, "day")} in the last year`}>
          {days.map((d) => <span key={key(d.date)} className={`day day-${level(d.count)}`} title={`${formatDate(d.date)}: ${plural(d.count, "submission")}`} />)}
        </div>
      </div>
    </div>
  );
};
