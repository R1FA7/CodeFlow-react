import { useLocation } from "react-router-dom";

const SITE = (import.meta.env.VITE_SITE_URL || "").replace(/\/$/, "");
const DEFAULT = "Solve programming problems, get a verdict in seconds and race others in timed contests.";

/** React 19 moves these into <head>. Pages behind a login ask search engines to stay out. */
export const Seo = ({ title, description = DEFAULT, noindex = false }) => {
  const { pathname } = useLocation();
  const full = title ? `${title} | CodeFlow` : "CodeFlow: programming contests in your browser";
  const origin = SITE || window.location.origin;
  return (
    <>
      <title>{full}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={origin + pathname} />
      <meta property="og:title" content={full} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={origin + pathname} />
      {noindex && <meta name="robots" content="noindex" />}
    </>
  );
};
