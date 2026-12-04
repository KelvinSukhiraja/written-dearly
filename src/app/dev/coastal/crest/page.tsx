import { notFound } from "next/navigation";
import { CoastalCrest } from "@/components/templates/coastal-crest";
import "@/components/templates/coastal.css";

const couples: [string | null, string | null][] = [
  ["Callum", "Marguerite"],
  ["Theo", "Eleanor"],
  ["William", "Maya"],
  ["Ian", "Isla"],
  ["Óscar", "Zoë"],
  ["quentin", "grace"],
  ["James", null],
  [null, null],
];

/** Development-only check of the Coastal crest with different initials. */
export default function CrestReview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <>
      {[false, true].map((light) => (
        <div
          key={String(light)}
          className={`coastal-invitation ${light ? "coastal-header-light" : ""}`}
          style={{
            maxWidth: "none",
            display: "flex",
            gap: 24,
            padding: 24,
            background: light ? "#665a48" : undefined,
          }}
        >
          {couples.map(([groom, bride], i) => (
            <div key={i} style={{ zoom: 1.8 }}>
              <CoastalCrest groom={groom} bride={bride} light={light} />
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
