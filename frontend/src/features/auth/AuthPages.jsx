import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { loginUser, registerUser } from "../../api/auth";
import { Balloon } from "../../components/Balloon";
import { Seo } from "../../components/Seo";
import { Button, Field } from "../../components/ui";
import { PasswordInput } from "./PasswordInput";

const DEMO = import.meta.env.VITE_DEMO_LOGIN && {
  login: import.meta.env.VITE_DEMO_LOGIN,
  password: import.meta.env.VITE_DEMO_PASSWORD,
};

const useAuth = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Drops what a visitor was shown, since problems now carry this person's progress.
    // The VisitorOnly guard then sends them on to where they were going.
    onSuccess: ({ data }) => {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "currentUser" });
      queryClient.setQueryData(["currentUser"], data);
    },
  });
};

const AuthPage = ({ title, children, footer }) => (
  <div className="auth">
    <div className="auth-balloons" aria-hidden="true">
      {["C", "A", "D"].map((l, i) => <Balloon key={l} letter={l} size={44} string={[24, 44, 14][i]} />)}
    </div>
    <h1>{title}</h1>
    {children}
    <p>{footer}</p>
  </div>
);

export const LoginPage = () => {
  const id = useId();
  const { search } = useLocation();
  const [form, setForm] = useState({ login: "", password: "" });
  const { mutate, isPending, error } = useAuth(loginUser);
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  return (
    <AuthPage title="Log in" footer={<>New here? <Link to={`/register${search}`}>Create an account</Link></>}>
      <Seo title="Log in" noindex />
      <form onSubmit={(e) => { e.preventDefault(); mutate(form); }}>
        <Field label="Username or email" id={`${id}-login`}>
          <input id={`${id}-login`} className="input" autoComplete="username" autoCapitalize="none" required value={form.login} onChange={set("login")} />
        </Field>
        <Field label="Password" id={`${id}-password`} error={error?.message}>
          <PasswordInput id={`${id}-password`} autoComplete="current-password" required value={form.password} onChange={set("password")} />
        </Field>
        <Button type="submit" busy={isPending} className="btn-wide">Log in</Button>
        {DEMO && <Button kind="line" className="btn-wide" disabled={isPending} onClick={() => mutate(DEMO)}>Try the demo account</Button>}
      </form>
    </AuthPage>
  );
};

export const RegisterPage = () => {
  const id = useId();
  const { search } = useLocation();
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "" });
  const { mutate, isPending, error } = useAuth(registerUser);
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  return (
    <AuthPage title="Create your account" footer={<>Already have one? <Link to={`/login${search}`}>Log in</Link></>}>
      <Seo title="Create an account" description="Create a free CodeFlow account to submit answers, join contests and earn a rating." />
      <form onSubmit={(e) => { e.preventDefault(); mutate(form); }}>
        <Field label="Name" id={`${id}-name`}><input id={`${id}-name`} className="input" autoComplete="name" required minLength={2} maxLength={60} value={form.name} onChange={set("name")} /></Field>
        <Field label="Username" id={`${id}-username`} hint="3 to 24 letters, numbers, dots, dashes or underscores. Everyone can see it.">
          <input id={`${id}-username`} className="input" autoComplete="username" autoCapitalize="none" required minLength={3} maxLength={24} value={form.username} onChange={set("username")} aria-describedby={`${id}-username-hint`} />
        </Field>
        <Field label="Email" id={`${id}-email`} hint="Only you can see it."><input id={`${id}-email`} className="input" type="email" autoComplete="email" required value={form.email} onChange={set("email")} /></Field>
        <Field label="Password" id={`${id}-password`} hint="At least 8 characters.">
          <PasswordInput id={`${id}-password`} autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} />
        </Field>
        {error && <div role="alert" className="field-error">{(error.errors?.length ? error.errors : [error.message]).map((m) => <p key={m}>{m}</p>)}</div>}
        <Button type="submit" busy={isPending} className="btn-wide">Create account</Button>
      </form>
    </AuthPage>
  );
};
