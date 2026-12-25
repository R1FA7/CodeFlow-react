import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

export const Button = ({ kind = "solid", busy = false, disabled, to, className = "", children, ...rest }) => {
  const classes = `btn btn-${kind} ${className}`;
  if (to) return <Link to={to} className={classes} {...rest}>{children}</Link>;
  return (
    <button type="button" className={classes} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {busy && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
};

export const Loading = ({ label = "Loading" }) => (
  <div className="loading" role="status">
    <span className="spinner" aria-hidden="true" /> {label}
  </div>
);

export const Empty = ({ title, children, action }) => (
  <div className="empty">
    <p className="empty-title">{title}</p>
    {children && <p>{children}</p>}
    {action}
  </div>
);

export const LoadError = ({ error, retry }) => (
  <Empty title={error?.status === 404 ? "This page doesn't exist" : "This didn't load"} action={retry && error?.status !== 404 && <Button kind="line" onClick={() => retry()}>Try again</Button>}>
    {error?.status === 404 ? "It may have been removed, or it isn't open yet." : error?.message}
  </Empty>
);

/** Wraps a query: spinner, error with a retry, or the page. */
export const Loaded = ({ query, children }) => {
  if (query.isPending) return <Loading />;
  if (query.isError && query.data === undefined) return <LoadError error={query.error} retry={query.refetch} />;
  return children(query.data);
};

export const PageHead = ({ title, children, action }) => (
  <header className="page-head">
    <div>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
    {action}
  </header>
);

export const Field = ({ label, hint, error, children, id }) => (
  <div className="field">
    <label htmlFor={id}>{label}</label>
    {children}
    {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
  </div>
);

export const Tabs = ({ tabs, value, onChange, label }) => {
  const list = useRef(null);
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.id === value);
    const next = (i + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    list.current.children[next].focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} ref={list} onKeyDown={move}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          tabIndex={t.id === value ? 0 : -1}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
};

/** The browser's own dialog: it traps focus, closes on Escape and blocks the page behind it. */
export const Dialog = ({ title, onClose, children, wide = false }) => {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal?.();
    return () => dialog.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "dialog dialog-wide" : "dialog"}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <h2>{title}</h2>
          <Button kind="quiet" onClick={onClose}>Close</Button>
        </div>
        {children}
      </div>
    </dialog>
  );
};
