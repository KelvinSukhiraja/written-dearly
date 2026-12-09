"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { requestPasswordReset, updatePassword, type ActionResult } from "@/app/dashboard/actions";
import { ArrowIcon } from "@/components/arrow-icon";
import { PageReveal } from "@/components/motion/page-reveal";
import styles from "./auth.module.css";

/** Step 1: ask for the email and send a reset link. */
export function ForgotPasswordForm({ expired = false }: { expired?: boolean }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(requestPasswordReset, null);
  const [email, setEmail] = useState("");

  if (state?.ok) {
    return (
      <div className={styles.panel} role="status">
        <h1>Check <em>your email</em></h1>
        <p className={styles.intro}>
          If <strong>{email}</strong> has an account, we&apos;ve sent it a link to choose a new
          password. Open it on this device. It may take a minute, so check your spam folder too.
        </p>
        <Link href="/login" className={styles.submit}>
          Back to log in <ArrowIcon direction="right" />
        </Link>
        <p className={styles.switch}>
          No email?{" "}
          {/* A full page load clears the sent state. */}
          <a href="/forgot-password">Send it again</a>
        </p>
      </div>
    );
  }

  return (
    <PageReveal className={styles.panel}>
      <h1 data-reveal>Forgot <em>your password?</em></h1>
      <p data-reveal className={styles.intro}>
        Enter the email you signed up with and we&apos;ll send you a link to choose a new one.
      </p>

      <form action={formAction} className={styles.form} aria-busy={pending} data-reveal>
        {expired ? (
          <p className={styles.error} role="alert">That reset link has expired or was already used. Please ask for a new one.</p>
        ) : null}
        <div className={styles.field}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={styles.input}
          />
        </div>
        {state && !state.ok ? <p className={styles.error} role="alert">{state.error}</p> : null}
        <button type="submit" disabled={pending} className={styles.submit}>
          {pending ? "Sending…" : <>Send reset link <ArrowIcon direction="right" /></>}
        </button>
      </form>

      <p data-reveal className={styles.switch}>
        Remembered it? <Link href="/login">Log in</Link>
      </p>
    </PageReveal>
  );
}

/** Step 2: after the email link, choose a new password. */
export function NewPasswordForm({ email }: { email: string | null }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(updatePassword, null);
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);

  if (!email) {
    return (
      <div className={styles.panel} role="status">
        <h1>Link <em>expired</em></h1>
        <p className={styles.intro}>
          This reset link has expired or was already used. Reset links only work once, and in the
          browser where you asked for them.
        </p>
        <Link href="/forgot-password" className={styles.submit}>
          Send a new link <ArrowIcon direction="right" />
        </Link>
      </div>
    );
  }

  return (
    <PageReveal className={styles.panel}>
      <h1 data-reveal>Choose <em>a new password</em></h1>
      <p data-reveal className={styles.intro}>
        For <strong>{email}</strong>. You&apos;ll go straight to your dashboard afterwards.
      </p>

      <form action={formAction} className={styles.form} aria-busy={pending} data-reveal>
        <div className={styles.field}>
          <label htmlFor="password">New password</label>
          <div className={styles.password}>
            <input
              id="password"
              name="password"
              type={shown ? "text" : "password"}
              minLength={6}
              required
              autoComplete="new-password"
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="password-hint"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={styles.input}
            />
            <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)}>
              {shown ? "Hide" : "Show"}
            </button>
          </div>
          <p id="password-hint" className={styles.hint}>At least 6 characters</p>
        </div>
        {state && !state.ok ? <p className={styles.error} role="alert">{state.error}</p> : null}
        <button type="submit" disabled={pending} className={styles.submit}>
          {pending ? "Saving…" : <>Save new password <ArrowIcon direction="right" /></>}
        </button>
      </form>
    </PageReveal>
  );
}
