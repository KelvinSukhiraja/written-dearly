import { notFound } from "next/navigation";
import "@/lib/testing/coastal-review-scrollbars.css";
import { CoastalContentReview } from "@/lib/testing/coastal-content-review";

export default function ContentReview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <CoastalContentReview />;
}
