import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/components/brand";
import { editorialItalic, editorialSerif } from "@/lib/fonts";
import styles from "./auth.module.css";

/** The landing page's doorway on one side, the form on plain paper on the other. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className={`${editorialSerif.variable} ${editorialItalic.variable} ${styles.page}`}>
      <div className={styles.wall}>
        <Image
          src="/brand/doorway.webp"
          alt=""
          fill
          loading="eager"
          sizes="(max-width: 860px) 1px, 50vw"
          className={styles.doorway}
        />
        <Link href="/" className={styles.brand} aria-label="Written Dearly home">
          <BrandLogo className={styles.logo} />
        </Link>
      </div>
      <div className={styles.sheet}>{children}</div>
    </main>
  );
}
