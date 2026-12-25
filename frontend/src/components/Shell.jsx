import { Bars3Icon, MagnifyingGlassIcon, MoonIcon, SunIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useLogout } from "../hooks/useLogout";
import { useTheme } from "../hooks/useTheme";
import { Balloon } from "./Balloon";
import { Button } from "./ui";

const QuickOpen = lazy(() => import("./QuickOpen").then((m) => ({ default: m.QuickOpen })));

const MAIN_LINKS = [
  ["/contests", "Contests"],
  ["/problemset", "Problems"],
  ["/leaderboard", "Leaderboard"],
  ["/playground", "Playground"],
];

const accountLinks = (user) => [
  ["/overview", "Overview"],
  ["/submissions", "Submissions"],
  ["/snippets", "Shared code"],
  ["/settings", "Settings"],
  user.setter && ["/host-contest", "Host a contest"],
  user.admin && ["/admin", "Admin"],
].filter(Boolean);

const ThemeButton = () => {
  const { theme, toggle } = useTheme();
  const Icon = theme === "dark" ? SunIcon : MoonIcon;
  const label = theme === "dark" ? "Use light colours" : "Use dark colours";
  return <button type="button" className="icon-btn" onClick={toggle} aria-label={label} title={label}><Icon /></button>;
};

const AccountMenu = ({ user, onLogout }) => {
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => {
      if (ref.current?.open && (e.key === "Escape" || (e.type === "pointerdown" && !ref.current.contains(e.target)))) {
        ref.current.open = false;
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details className="account" ref={ref}>
      <summary>{user.username}</summary>
      <div className="account-menu" onClick={() => { ref.current.open = false; }}>
        {accountLinks(user).map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        <button type="button" onClick={onLogout}>Log out</button>
      </div>
    </details>
  );
};

const MobileMenu = ({ user, onLogout, onClose }) => (
  <nav className="mobile-menu" aria-label="Menu" onClick={(e) => e.target.closest("a, button") && onClose()}>
    {MAIN_LINKS.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
    <hr />
    {user ? (
      <>
        {accountLinks(user).map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        <button type="button" onClick={onLogout}>Log out</button>
      </>
    ) : (
      <div className="mobile-auth">
        <Button to="/register">Create account</Button>
        <Button to="/login" kind="line">Log in</Button>
      </div>
    )}
  </nav>
);

export const Shell = () => {
  const { data: user } = useCurrentUser();
  const { mutate: logout } = useLogout();
  const { pathname } = useLocation();
  // Remembering where the menu was opened closes it whenever the page changes.
  const [menuAt, setMenuAt] = useState(null);
  const [searching, setSearching] = useState(false);
  const menuOpen = menuAt === pathname;

  useEffect(() => {
    const open = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", open);
    return () => window.removeEventListener("keydown", open);
  }, []);

  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <Link to="/" className="brand">
          <Balloon letter="" size={22} state="solved" className="brand-mark" /> CodeFlow
        </Link>
        <nav className="topbar-nav" aria-label="Main">
          {MAIN_LINKS.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div className="topbar-end">
          <button type="button" className="icon-btn" onClick={() => setSearching(true)} aria-label="Find a problem or page" title="Find a problem or page (Ctrl K)">
            <MagnifyingGlassIcon />
          </button>
          <ThemeButton />
          <div className="topbar-account">
            {user ? <AccountMenu user={user} onLogout={() => logout()} /> : (
              <>
                <Button to="/login" kind="quiet">Log in</Button>
                <Button to="/register">Create account</Button>
              </>
            )}
          </div>
          <button type="button" className="icon-btn menu-btn" aria-expanded={menuOpen} aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuAt(menuOpen ? null : pathname)}>
            {menuOpen ? <XMarkIcon /> : <Bars3Icon />}
          </button>
        </div>
      </header>
      {menuOpen && <MobileMenu user={user} onLogout={() => logout()} onClose={() => setMenuAt(null)} />}
      <main id="main" className="shell-main" tabIndex={-1}><Outlet /></main>
      {searching && <Suspense fallback={null}><QuickOpen user={user} onClose={() => setSearching(false)} /></Suspense>}
      <ScrollRestoration />
    </div>
  );
};
