"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowIcon } from "@/components/arrow-icon";
import { BrandLogo } from "@/components/brand";
import { dearlyDisplay, editorialItalic, editorialSerif } from "@/lib/fonts";
import { gsap, useGSAP } from "@/lib/gsap-client";
import { EmbossedWall, type Camera } from "./embossed-wall";
import { ProcessSteps } from "./process-steps";
import s from "./calm-landing.module.css";

gsap.registerPlugin(ScrollTrigger);

/** Calla lily sprays that frame the title, one in each corner. */
const lilies = ["top-left", "top-right", "bottom-left", "bottom-right"] as const;

/** The site's call to action: a quiet label with the arrow in its own disc. */
function Cta({ solid = false }: { solid?: boolean }) {
  return (
    <Link href="/signup" className={`${s.cta} ${solid ? s.ctaSolid : ""}`}>
      <span>Create your invitation</span>
      <span className={s.ctaDisc}><ArrowIcon direction="up-right" /></span>
    </Link>
  );
}

export function CalmLanding() {
  const root = useRef<HTMLDivElement>(null);
  const camera = useRef<Camera>({ pan: 0, part: 0, zoom: 0 });
  // Without WebGL the same sections are simply laid out one after another.
  const [still, setStill] = useState(false);
  const markStill = useCallback(() => setStill(true), []);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ defaults: { ease: "power4.out" } })
        .from("[data-line]", { yPercent: 115, rotate: 4, duration: 1.65, stagger: 0.14 })
        .from("[data-wax]", { scale: 0.15, rotationY: -160, rotationZ: -20, opacity: 0, duration: 2 }, 0.35)
        .from("[data-lily]", { opacity: 0, scale: 0.82, duration: 2.4, stagger: 0.12, ease: "power2.out" }, 0.2)
        .from("[data-note] > *", { opacity: 0, y: 12, duration: 1.1, stagger: 0.08 }, 0.85);
      if (!still) {
        // Down the wall, the curtains part, and on through the arch.
        gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: "[data-journey]", start: "top top", end: "bottom bottom", scrub: 0.8 },
        })
          .to("[data-drift-left]", { xPercent: -14, duration: 1 }, 0)
          .to("[data-drift-right]", { xPercent: 14, duration: 1 }, 0)
          .to("[data-seal-turn]", { rotationY: 155, rotationZ: 20, duration: 1 }, 0)
          // The lilies belong to the wall, so they leave at its pace.
          .to("[data-lilies]", { y: () => -innerHeight, duration: 1.05 }, 0)
          // The lettering is nearer than the wall, so it leaves a little faster.
          .to("[data-title]", { y: () => innerHeight * -1.3, duration: 1.05 }, 0)
          .to("[data-note]", { y: () => innerHeight * -1.12, duration: 1.05 }, 0)
          .to(camera.current, { pan: 1, duration: 1.05 }, 0)
          .to(camera.current, { part: 1, duration: 0.95, ease: "power1.inOut" }, 0.95)
          .to(camera.current, { zoom: 1, duration: 1.35, ease: "power1.in" }, 1.5)
          // Inside, the shore settles, the phone comes in, and its screen scrolls with the page.
          .fromTo("[data-shore]", { scale: 1.3 }, { scale: 1, duration: 1.45, ease: "power1.out" }, 1.4)
          .fromTo("[data-phone]", { x: () => innerWidth * 0.2, scale: 0.8 }, { x: 0, scale: 1, duration: 1.1, ease: "power2.out" }, 1.85)
          .from("[data-words]", { opacity: 0, y: 30, duration: 0.35, ease: "power1.out" }, 2.55)
          .to("[data-screen]", { y: () => {
            const image = root.current!.querySelector<HTMLElement>("[data-screen]")!;
            return image.parentElement!.clientHeight - image.offsetHeight;
          }, duration: 1.95 }, 3.05)
          .fromTo("[data-shore] img", { yPercent: 0 }, { yPercent: -5, duration: 3.6 }, 2.5)
          // The next page slides over while this one drifts up more slowly.
          .to("[data-room]", { y: () => innerHeight * -0.22, duration: 1 }, 5.1);
      }
      // A slow breath in the stems, never enough to notice on its own.
      gsap.to("[data-lily] img", { rotate: (i) => (i % 2 ? -1.4 : 1.4), duration: 7, ease: "sine.inOut", yoyo: true, repeat: -1 });
      gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((el) => {
        gsap.from(el, { y: 28, opacity: 0, duration: 1.3, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 88%" } });
      });
      let active = true;
      document.fonts.ready.then(() => { if (active) ScrollTrigger.refresh(); });
      return () => { active = false; };
    });
    return () => media.revert();
  }, { scope: root, dependencies: [still], revertOnUpdate: true });

  return (
    <div ref={root} className={`${dearlyDisplay.variable} ${editorialSerif.variable} ${editorialItalic.variable} ${s.page} ${still ? s.flat : ""}`}>
      <a className={s.skip} href="#main">Skip to content</a>
      <header className={s.header}>
        <a href="#how">How it works</a>
        <Link href="/" aria-label="Written Dearly home" className={s.brand}><BrandLogo className={s.brandLogo} /></Link>
        <Link href="/login">Log in</Link>
      </header>
      <main id="main">
        <div className={s.journey} data-journey>
        <div className={s.stage}>
        <section className={s.hero} aria-labelledby="hero-title">
          <div className={s.wall}><EmbossedWall camera={camera} onStill={markStill} /></div>
          <div className={s.lilies} data-lilies aria-hidden="true">
            {lilies.map((corner) => (
              <span key={corner} className={s[corner]} data-lily>
                <Image src={`/landing-index/lilies/${corner}.webp`} alt="" width={720} height={630} sizes="(max-width: 700px) 44vw, 17vw" priority />
              </span>
            ))}
          </div>
          <h1 id="hero-title" className={s.title} data-title aria-label="For the love of a lifetime.">
            <span className={s.row} aria-hidden="true"><span data-drift-left><span data-line>For the</span></span></span>
            <span className={s.row} aria-hidden="true">
              <span data-drift-right><span data-line>Love</span></span>
              <span className={s.sealSpace}><span className={s.sealMove} data-seal-turn><span className={s.seal} data-wax>
                <span className={s.sealFace}><BrandLogo variant="mark" className={s.sealMark} /><span>WITH LOVE</span></span>
              </span></span></span>
              <span data-drift-right><span data-line>of</span></span>
            </span>
            <span className={s.row} aria-hidden="true"><span data-drift-left><span data-line>a lifetime.</span></span></span>
          </h1>
          <div className={s.note} data-note>
            <div className={s.noteText}>
              <p className={s.noteLabel}>Digital wedding invitations</p>
              <p className={s.noteLine}>Every bit as personal <em>as paper.</em></p>
              <p className={s.noteSub}>With your guest list and replies in one place.</p>
            </div>
            <div className={s.scrollCue} aria-hidden="true"><span>Scroll</span><i /></div>
            <Link href="/signup" className={s.badge} aria-label="Create your invitation">
              <svg className={s.badgeRing} viewBox="0 0 120 120" aria-hidden="true">
                <path id="cta-ring" d="M60 60m-47 0a47 47 0 1 1 94 0a47 47 0 1 1-94 0" fill="none" />
                <text><textPath href="#cta-ring">Create your invitation · Create your invitation · </textPath></text>
              </svg>
              <span className={s.badgeDisc}><ArrowIcon direction="up-right" /></span>
            </Link>
          </div>
        </section>

        <section className={s.room} aria-labelledby="room-title">
          <div className={s.view} data-room>
            <div className={s.shore} data-shore>
              <Image src="/landing-index/shoreline.webp" alt="A couple standing together in the shallow waves of a quiet beach" width={1333} height={2000} sizes="(max-width: 700px) 180vw, 100vw" quality={75} loading="eager" />
            </div>
            <div className={s.words} data-words>
              <h2 id="room-title">Your digital invitation, written dearly.</h2>
              <p>Choose a design, then fill it with your names, photographs and music.</p>
            </div>
            <div className={s.phone} data-phone>
              <div className={s.screen}>
                <Image data-screen src="/landing-index/invitation-scroll.webp" alt="A Coastal invitation on a phone, from the cover for Theo and Eleanor to the details, RSVP and gallery" width={640} height={6482} unoptimized loading="eager" />
              </div>
            </div>
          </div>
        </section>
        </div>
        </div>

        <div className={s.sheet}>
          <section id="how" className={s.how} aria-labelledby="how-title">
            <h2 id="how-title" data-rise>From first word <i>to first dance</i></h2>
            <ProcessSteps />
          </section>
        </div>
      </main>
      <footer className={s.footer}>
        <div className={s.invite}>
          <p className={s.eyebrow}>Begin yours</p>
          <p className={s.footerLine}>A beautiful beginning is <em>only a few words away.</em></p>
          <div className={s.inviteAction}>
            <p>Choose a design, add your names and photographs, and share it with every guest.</p>
            <Cta solid />
          </div>
        </div>
        <div className={s.footerTop}>
          <p className={s.footerAbout}>Written Dearly<br />Digital wedding invitations</p>
          <nav aria-label="Footer">
            <div>
              <h2>Explore</h2>
              <a href="#main">Home</a>
              <a href="#how">How it works</a>
            </div>
            <div>
              <h2>Account</h2>
              <Link href="/signup">Sign up</Link>
              <Link href="/login">Log in</Link>
            </div>
          </nav>
        </div>
        <div className={s.footerEnd}>
          <BrandLogo className={s.footerLogo} />
          <p>© {new Date().getFullYear()} Written Dearly</p>
        </div>
      </footer>
    </div>
  );
}
