import type { ReactNode } from "react";
import { BrandLogo } from "./brand";
import { dearlyDisplay } from "@/lib/fonts";
import s from "./brand-message.module.css";

/** Full-page message in the Written Dearly style, for missing and failed pages. */
export function BrandMessage({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <main className={`${dearlyDisplay.variable} ${s.page}`}>
      <div className={s.logo} role="img" aria-label="Written Dearly">
        <BrandLogo />
      </div>
      <div className={s.body}>
        <h1>{title}</h1>
        <p>{children}</p>
        {action}
      </div>
    </main>
  );
}

export const brandActionClass = s.action;
