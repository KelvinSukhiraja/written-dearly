"use client";
import { BrandMessage, brandActionClass } from "@/components/brand-message";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <BrandMessage
      title="This page didn’t load"
      action={
        <button type="button" className={brandActionClass} onClick={() => retry()}>
          Try again
        </button>
      }
    >
      Check your connection and try again. Anything you’ve already saved is
      safe.
    </BrandMessage>
  );
}
