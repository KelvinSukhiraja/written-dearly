"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signIn, signUp, type ActionResult } from "@/app/dashboard/actions";
import { ArrowIcon } from "@/components/arrow-icon";
import { PageReveal } from "@/components/motion/page-reveal";
import styles from "./auth.module.css";

export function AuthForm({
  mode,
  nextPath = "/dashboard",
}: {
  mode: "login" | "signup";
  nextPath?: string;
}) {
  const signup = mode === "signup";
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    signup ? signUp : signIn,
    null,
  );
  // Held here so that a rejected attempt keeps what was typed.
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [shown, setShown] = useState(false);
  const bind = (key: keyof typeof values) => ({
    id: key,
    name: key,
    value: values[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setValues((now) => ({ ...now, [key]: event.target.value })),
    required: true,
    className: styles.input,
  });

  // Signing up only returns successfully when the email still has to be confirmed.
  if (signup && state?.ok) {
    return (
      <div className={styles.panel} role="status">
        <h1>Check <em>your email</em></h1>
        <p className={styles.intro}>
          We sent a link to <strong>{values.email}</strong>. Open it to confirm your
          account, then log in.
        </p>
        <Link href="/login" className={styles.submit}>
          Log in <ArrowIcon direction="right" />
        </Link>
      </div>
    );
  }

  return (
    <PageReveal className={styles.panel}>
      <h1 data-reveal>
        {signup ? <>Create <em>your account</em></> : <>Welcome <em>back</em></>}
      </h1>
      <p data-reveal className={styles.intro}>
        {signup
          ? "Your invitation, guest list and replies, all in one place."
          : "Log in to your invitation and guest list."}
      </p>

      <form action={formAction} className={styles.form} aria-busy={pending} data-reveal>
        <input type="hidden" name="next" value={nextPath} />
        {signup ? (
          <div className={styles.field}>
            <label htmlFor="name">Your name</label>
            <input {...bind("name")} autoComplete="name" />
          </div>
        ) : null}
        <div className={styles.field}>
          <label htmlFor="email">Email</label>
          <input {...bind("email")} type="email" autoComplete="email" />
        </div>
        <div className={styles.field}>
          <div className={styles.labelRow}>
            <label htmlFor="password">Password</label>
            {signup ? null : <Link href="/forgot-password" className={styles.forgot}>Forgot password?</Link>}
          </div>
          <div className={styles.password}>
            <input
              {...bind("password")}
              type={shown ? "text" : "password"}
              minLength={6}
              autoComplete={signup ? "new-password" : "current-password"}
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby={signup ? "password-hint" : undefined}
            />
            <button
              type="button"
              aria-label={shown ? "Hide password" : "Show password"}
              onClick={() => setShown(!shown)}
            >
              {shown ? "Hide" : "Show"}
            </button>
          </div>
          {signup ? (
            <p id="password-hint" className={styles.hint}>At least 6 characters</p>
          ) : null}
        </div>
        {state && !state.ok ? (
          <p className={styles.error} role="alert">{state.error}</p>
        ) : null}
        <button type="submit" disabled={pending} className={styles.submit}>
          {pending ? "Please wait…" : (
            <>{signup ? "Create account" : "Log in"} <ArrowIcon direction="right" /></>
          )}
        </button>
      </form>

      <p data-reveal className={styles.switch}>
        {signup ? "Already have an account?" : "New to Written Dearly?"}{" "}
        <Link href={signup ? "/login" : "/signup"}>
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </PageReveal>
  );
}
