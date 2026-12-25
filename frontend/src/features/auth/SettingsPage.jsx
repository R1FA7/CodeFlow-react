import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { updateUser } from "../../api/auth";
import { Seo } from "../../components/Seo";
import { Button, Field, PageHead } from "../../components/ui";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { toast } from "../../lib/toast";
import { PasswordInput } from "./PasswordInput";

const useUpdate = (onDone) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUser,
    onSuccess: ({ data, message }) => {
      queryClient.setQueryData(["currentUser"], data);
      queryClient.invalidateQueries({ queryKey: ["overview"] });
      toast.good(message);
      onDone();
    },
  });
};

const ProfileForm = ({ user }) => {
  const [form, setForm] = useState({ name: user.name, username: user.username, email: user.email, currentPassword: "" });
  const update = useUpdate(() => setForm((f) => ({ ...f, currentPassword: "" })));
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  const emailChanged = form.email !== user.email;
  const changed = emailChanged || form.name !== user.name || form.username !== user.username;
  return (
    <form className="block" onSubmit={(e) => { e.preventDefault(); update.mutate(form); }}>
      <h2>Profile</h2>
      <Field label="Name" id="s-name"><input id="s-name" className="input" autoComplete="name" required value={form.name} onChange={set("name")} /></Field>
      <Field label="Username" id="s-username" hint="Your profile's address changes with it."><input id="s-username" className="input" autoComplete="username" autoCapitalize="none" required value={form.username} onChange={set("username")} /></Field>
      <Field label="Email" id="s-email"><input id="s-email" className="input" type="email" autoComplete="email" required value={form.email} onChange={set("email")} /></Field>
      {emailChanged && (
        <Field label="Current password" id="s-current" hint="Needed to change your email."><PasswordInput id="s-current" autoComplete="current-password" required value={form.currentPassword} onChange={set("currentPassword")} /></Field>
      )}
      {update.error && <p className="field-error" role="alert">{update.error.message}</p>}
      <Button type="submit" busy={update.isPending} disabled={!changed}>Save profile</Button>
    </form>
  );
};

const EMPTY = { currentPassword: "", password: "", confirmPassword: "" };

const PasswordForm = () => {
  const [form, setForm] = useState(EMPTY);
  const update = useUpdate(() => setForm(EMPTY));
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  const mismatch = form.confirmPassword && form.password !== form.confirmPassword;
  return (
    <form className="block" onSubmit={(e) => { e.preventDefault(); if (!mismatch) update.mutate(form); }}>
      <h2>Password</h2>
      <Field label="Current password" id="p-current"><PasswordInput id="p-current" autoComplete="current-password" required value={form.currentPassword} onChange={set("currentPassword")} /></Field>
      <Field label="New password" id="p-new" hint="At least 8 characters. Your other devices are logged out."><PasswordInput id="p-new" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} /></Field>
      <Field label="New password again" id="p-again" error={mismatch && "The new passwords do not match"}><PasswordInput id="p-again" autoComplete="new-password" required value={form.confirmPassword} onChange={set("confirmPassword")} /></Field>
      {update.error && <p className="field-error" role="alert">{update.error.message}</p>}
      <Button type="submit" busy={update.isPending}>Change password</Button>
    </form>
  );
};

export const SettingsPage = () => {
  const { data: user } = useCurrentUser();
  return (
    <div className="page page-form">
      <Seo title="Settings" noindex />
      <PageHead title="Settings" />
      <ProfileForm user={user} />
      <PasswordForm />
    </div>
  );
};
