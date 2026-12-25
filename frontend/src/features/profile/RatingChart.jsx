import { useState } from "react";
import { Link } from "react-router-dom";
import { formatDate } from "../../lib/format";

const W = 640;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 28, left: 44 };

const niceStep = (range) => {
  const rough = range / 4 || 1;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough);
};

/** Rating after each contest. Hand-drawn SVG, so no chart library has to load. */
export const RatingChart = ({ history }) => {
  const [active, setActive] = useState(history.length - 1);
  const values = [0, ...history.map((h) => h.rating)];
  const step = niceStep(Math.max(...values) - Math.min(...values));
  const low = Math.floor(Math.min(...values) / step) * step;
  const high = Math.max(low + step, Math.ceil(Math.max(...values) / step) * step);

  const x = (i) => PAD.left + (history.length === 1 ? 0.5 : i / (history.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v) => H - PAD.bottom - ((v - low) / (high - low)) * (H - PAD.top - PAD.bottom);
  const lines = [];
  for (let v = low; v <= high; v += step) lines.push(v);
  const shown = history[Math.min(active, history.length - 1)];

  return (
    <figure className="rating-chart">
      <figcaption>
        <Link to={`/contests/${shown.contestId}`}>{shown.contestName}</Link>, {formatDate(shown.contestDate)}: rating{" "}
        <b>{shown.rating}</b> ({shown.delta >= 0 ? "up" : "down"} {Math.abs(shown.delta)})
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Rating after each contest">
        {lines.map((v) => (
          <g key={v}>
            <line className={v === 0 ? "axis" : "grid"} x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
            <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end">{v}</text>
          </g>
        ))}
        <polyline className="line" points={history.map((h, i) => `${x(i)},${y(h.rating)}`).join(" ")} />
        {history.map((h, i) => (
          <circle key={h.contestId} className={i === active ? "point is-active" : "point"} cx={x(i)} cy={y(h.rating)} r={i === active ? 6 : 4}
            tabIndex={0} role="img" aria-label={`${h.contestName}, ${formatDate(h.contestDate)}, rating ${h.rating}`}
            onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} onFocus={() => setActive(i)} />
        ))}
        <text x={x(0)} y={H - 8} textAnchor={history.length === 1 ? "middle" : "start"}>{formatDate(history[0].contestDate)}</text>
        {history.length > 1 && <text x={x(history.length - 1)} y={H - 8} textAnchor="end">{formatDate(history.at(-1).contestDate)}</text>}
      </svg>
    </figure>
  );
};
