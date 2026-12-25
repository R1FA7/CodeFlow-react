import { balloonIndex } from "../lib/balloons";

const SHAPE = "M20 2C9.8 2 3 9.8 3 19.4 3 29.6 11 38.5 17.6 41.4L15.4 45.6H24.6L22.4 41.4C29 38.5 37 29.6 37 19.4 37 9.8 30.2 2 20 2Z";

/** A problem's balloon. Filled once solved, outlined before that. */
export const Balloon = ({ letter, state = "solved", size = 32, string = 0, title, className = "" }) => (
  <svg
    className={`balloon balloon-${balloonIndex(letter)} is-${state} ${className}`}
    width={size}
    height={(size * (47 + string)) / 40}
    viewBox={`0 0 40 ${47 + string}`}
    role={title ? "img" : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
  >
    {string > 0 && (
      <path className="balloon-string" d={`M20 45q5 ${string * 0.3} 0 ${string * 0.55}t0 ${string * 0.45}`} />
    )}
    <path className="balloon-body" d={SHAPE} />
    <text x="20" y="26.5" textAnchor="middle">{letter}</text>
  </svg>
);

const WORDS = { solved: "solved", tried: "tried, not solved yet" };

/** The balloon beside a problem's name, with its state in words for screen readers. */
export const ProblemBalloon = ({ letter, progress, size = 32 }) => (
  <Balloon
    letter={letter}
    size={size}
    state={progress || "none"}
    title={`Problem ${letter}${progress ? `, ${WORDS[progress]}` : ""}`}
  />
);
