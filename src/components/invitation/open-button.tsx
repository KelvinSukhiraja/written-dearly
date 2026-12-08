"use client";
import { useFormStatus } from "react-dom";

export function OpenButton({ className }: { className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? "Opening…" : "Open my invitation"}
    </button>
  );
}
