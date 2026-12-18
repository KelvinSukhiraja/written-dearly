"use client";

import { useRef, type ReactNode } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap, useGSAP } from "@/lib/gsap-client";
import s from "./process-steps.module.css";

gsap.registerPlugin(ScrollTrigger);

/** pathLength lets CSS draw a line without knowing its real length. */
const line = { pathLength: 1 } as const;

const steps: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Create your account",
    text: "Sign up to get started.",
    icon: (
      <>
        <circle className={s.nod} {...line} cx="32" cy="19" r="11" />
        <path {...line} d="M11 56v-6a13 13 0 0 1 13-13h16a13 13 0 0 1 13 13v6Z" />
      </>
    ),
  },
  {
    title: "Choose your design",
    text: "Browse and select your favourite invitation design.",
    icon: (
      <path className={s.beat} {...line} d="M32 54 10.5 31.5a13 13 0 0 1 0-18.5 13.5 13.5 0 0 1 19 0l2.5 2.5 2.5-2.5a13.5 13.5 0 0 1 19 0 13 13 0 0 1 0 18.5Z" />
    ),
  },
  {
    title: "Fill in your details",
    text: "Add your event information.",
    icon: (
      <>
        <rect {...line} x="10" y="7" width="44" height="50" rx="7" />
        <path className={s.write} style={{ animationDelay: "0.10s" }} {...line} d="M19 20h26" />
        <path className={s.write} style={{ animationDelay: "0.22s" }} {...line} d="M19 28h26" />
        <path className={s.write} style={{ animationDelay: "0.34s" }} {...line} d="M19 36h26" />
        <path className={s.write} style={{ animationDelay: "0.46s" }} {...line} d="M19 44h26" />
      </>
    ),
  },
  {
    title: "Complete payment",
    text: "Confirm your order.",
    icon: (
      <>
        <g className={s.tap}>
          <rect {...line} x="4" y="12" width="56" height="40" rx="5" />
          <path {...line} d="M4 20h56" />
          <path {...line} d="M4 27h56" />
          <rect {...line} x="10" y="35" width="17" height="9" />
          <circle {...line} cx="42" cy="40" r="6" />
          <circle {...line} cx="50" cy="40" r="6" />
        </g>
      </>
    ),
  },
  {
    title: "Add your guests",
    text: "Create and manage your guest list.",
    icon: (
      <>
        <circle {...line} cx="27" cy="19" r="11" />
        <path {...line} d="M38 56H7v-6a13 13 0 0 1 13-13h14a13 13 0 0 1 8 3" />
        <path className={s.plus} {...line} d="M51 39v18M42 48h18" />
      </>
    ),
  },
  {
    title: "Send & share",
    text: "Send each guest their own link on WhatsApp. It goes live with your first send.",
    icon: (
      <>
        <path {...line} d="M22 25H14a4 4 0 0 0-4 4v24a4 4 0 0 0 4 4h36a4 4 0 0 0 4-4V29a4 4 0 0 0-4-4h-8" />
        <path className={s.lift} {...line} d="M32 42V7M22 17 32 7l10 10" />
      </>
    ),
  },
  {
    title: "Track your RSVPs",
    text: "Monitor guest responses and confirmations directly from your dashboard.",
    icon: (
      <>
        <rect {...line} x="4" y="11" width="56" height="42" rx="5" />
        <path {...line} d="M4 20h56" />
        <path {...line} d="M9 15.5h1" />
        <path {...line} d="M14 15.5h1" />
        <path {...line} d="M19 15.5h1" />
        <text className={s.pop} x="32" y="42" textAnchor="middle">RSVP</text>
      </>
    ),
  },
  {
    title: "Welcome your guests",
    text: "Verify and confirm arrivals by QR pass or by name.",
    icon: (
      <>
        <rect {...line} x="4" y="8" width="56" height="48" rx="5" />
        <path {...line} d="M4 17h56" />
        <path {...line} d="M9 12.5h1" />
        <path {...line} d="M14 12.5h1" />
        <path {...line} d="M19 12.5h1" />
        {[26, 37, 48].map((y) => (
          <g key={y}>
            <circle {...line} cx="14" cy={y} r="3" />
            <path {...line} d={`M22 ${y}h18`} />
            <path className={s.write} style={{ animationDelay: `${(y - 26) / 50 + 0.15}s` }} {...line} d={`m46 ${y} 3 3 5-6`} />
          </g>
        ))}
      </>
    ),
  },
];

type Point = { x: number; y: number };

/** One line of handwriting per row, in page pixels so the loops never distort. */
function inkRows(seals: Point[], left: number, right: number) {
  const rows: { index: number; point: Point }[][] = [];
  seals.forEach((point, index) => {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].point.y - point.y) < 40) row.push({ index, point });
    else rows.push([{ index, point }]);
  });
  const single = rows.every((row) => row.length === 1);
  const heart = ({ x, y }: Point) =>
    `C${x} ${y + 12} ${x - 30} ${y - 4} ${x - 30} ${y - 22}C${x - 30} ${y - 42} ${x - 4} ${y - 42} ${x} ${y - 24}C${x + 4} ${y - 42} ${x + 30} ${y - 42} ${x + 30} ${y - 22}C${x + 30} ${y - 4} ${x + 6} ${y + 10} ${x} ${y + 22}`;

  if (single) {
    // Phones: one line winds down through the seals.
    const parts = [`M${seals[0].x} ${seals[0].y}`];
    seals.slice(1).forEach((b, i) => {
      const a = seals[i], h = b.y - a.y, bend = i % 2 ? -26 : 26;
      parts.push(`C${a.x + bend} ${a.y + h * 0.38} ${b.x - bend} ${a.y + h * 0.62} ${b.x} ${b.y}`);
    });
    const { x, y } = seals.at(-1)!, top = y + 86;
    const tail = `C${x - 14} ${y + 50} ${x - 12} ${top - 16} ${x} ${top}C${x + 4} ${top - 17} ${x + 27} ${top - 15} ${x + 27} ${top + 3}C${x + 27} ${top + 19} ${x + 6} ${top + 29} ${x} ${top + 40}C${x - 6} ${top + 29} ${x - 27} ${top + 19} ${x - 27} ${top + 3}C${x - 27} ${top - 15} ${x - 4} ${top - 17} ${x} ${top}`;
    return [{ parts, steps: seals.map((_, i) => i), tail }];
  }

  return rows.map((row, r) => {
    const first = row[0].point, last = row.at(-1)!.point, y = first.y;
    const parts = [
      r === 0
        ? `M${first.x} ${y}`
        : `M${left} ${y - 20}C${left + (first.x - left) * 0.4} ${y - 34} ${left + (first.x - left) * 0.6} ${y + 26} ${first.x} ${y}`,
    ];
    row.slice(1).forEach(({ point: b }, i) => {
      const a = row[i].point, gap = b.x - a.x, m = (a.x + b.x) / 2 + 4;
      // A cursive loop, like the W in the wordmark.
      parts.push(
        `C${a.x + gap * 0.32} ${y + 40} ${m + 44} ${y + 34} ${m + 25} ${y - 12}C${m + 14} ${y - 42} ${m - 14} ${y - 42} ${m - 25} ${y - 12}C${m - 44} ${y + 34} ${b.x - gap * 0.32} ${y + 40} ${b.x} ${y}`,
      );
    });
    const final = r === rows.length - 1;
    const end = { x: Math.min(last.x + 170, right - 60), y: y + 6 };
    const tail = final
      ? `C${last.x + 60} ${y + 44} ${end.x - 34} ${y + 46} ${end.x} ${end.y + 22}` + heart(end)
      : `C${last.x + (right - last.x) * 0.4} ${y + 40} ${last.x + (right - last.x) * 0.6} ${y - 34} ${right} ${y - 14}`;
    return { parts, steps: row.map(({ index }) => index), tail };
  });
}

export function ProcessSteps() {
  const root = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const box = root.current, svg = ink.current;
      if (!box || !svg) return;
      const items = gsap.utils.toArray<HTMLElement>("[data-step]", box);
      const nib = svg.querySelector("circle")!;
      let lines: { path: SVGPathElement; from: number; length: number }[] = [];
      let total = 1;
      let reach: number[] = [];

      function measure() {
        svg!.querySelectorAll("path").forEach((path) => path.remove());
        const frame = box!.getBoundingClientRect();
        const seals = items.map((item) => {
          const seal = item.querySelector("[data-seal]")!.getBoundingClientRect();
          return { x: seal.left - frame.left + seal.width / 2, y: seal.top - frame.top + seal.height / 2 };
        });
        lines = [];
        reach = [];
        total = 0;
        for (const row of inkRows(seals, -frame.left - 8, document.documentElement.clientWidth - frame.left + 8)) {
          const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
          svg!.insertBefore(path, nib);
          let d = "";
          row.parts.forEach((part, i) => {
            d += part;
            path.setAttribute("d", d);
            reach[row.steps[i]] = total + path.getTotalLength();
          });
          path.setAttribute("d", d + row.tail);
          const length = path.getTotalLength();
          path.style.strokeDasharray = `${length} ${length}`;
          lines.push({ path, from: total, length });
          total += length;
        }
      }
      function write(progress: number) {
        const done = progress * total;
        for (const { path, from, length } of lines) {
          const here = gsap.utils.clamp(0, length, done - from);
          path.style.strokeDashoffset = `${length - here}`;
          // Round caps would leave a dot before the line has started.
          path.style.visibility = here > 0 ? "visible" : "hidden";
          if (here > 0 && here < length) {
            const tip = path.getPointAtLength(here);
            nib.setAttribute("cx", `${tip.x}`);
            nib.setAttribute("cy", `${tip.y}`);
          }
        }
        nib.style.opacity = progress > 0 && progress < 1 ? "1" : "0";
        items.forEach((item, i) => {
          item.toggleAttribute("data-reached", progress > 0 && done >= reach[i] - 24);
        });
      }

      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: reduce)", () => {
        const draw = () => { measure(); write(1); };
        draw();
        ScrollTrigger.addEventListener("refresh", draw);
        return () => ScrollTrigger.removeEventListener("refresh", draw);
      });
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const pen = { progress: 0 };
        measure();
        write(0);
        const tween = gsap.to(pen, {
          progress: 1,
          ease: "none",
          onUpdate: () => write(pen.progress),
          scrollTrigger: {
            trigger: box,
            start: "top 68%",
            end: () => (box.offsetHeight > innerHeight ? "bottom 66%" : "bottom 54%"),
            scrub: 0.9,
            invalidateOnRefresh: true,
          },
        });
        const redraw = () => { measure(); write(pen.progress); };
        ScrollTrigger.addEventListener("refresh", redraw);
        return () => {
          ScrollTrigger.removeEventListener("refresh", redraw);
          tween.scrollTrigger?.kill();
          tween.kill();
        };
      });
      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className={s.process}>
      <svg ref={ink} className={s.ink} aria-hidden="true">
        <circle r="5" />
      </svg>
      <ol className={s.steps}>
        {steps.map((step, i) => (
          <li key={step.title} data-step>
            <span className={s.seal} data-seal>
              <svg viewBox="0 0 64 64" aria-hidden="true">{step.icon}</svg>
            </span>
            <div>
              <p className={s.number}>Step {i + 1}</p>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
