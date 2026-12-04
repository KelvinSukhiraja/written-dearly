"use client";

import { ArrowIcon } from "@/components/arrow-icon";
import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap, useGSAP } from "@/lib/gsap-client";
import { BrandLogo } from "@/components/brand";
import { dearlyDisplay } from "@/lib/fonts";
import { ProcessSteps } from "./process-steps";
import s from "./studio-landing.module.css";

gsap.registerPlugin(ScrollTrigger);

function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" strokeWidth="1.5" /></svg>;
}

export function StudioLanding() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add({ motion: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 800px)" }, (context) => {
      if (!context.conditions?.motion) return;
      const wide = context.conditions.wide;
      gsap.timeline({ defaults: { ease: "power4.out" } })
        .from("[data-opening-line]", { yPercent: 115, rotate: 4, duration: 1.65, stagger: .14 })
        .from("[data-seal-intro]", { scale: .15, rotationY: -160, rotationZ: -20, opacity: 0, duration: 2 }, .35)
        .from("[data-opening-detail]", { opacity: 0, y: 12, duration: 1.1 }, .85);
      gsap.from("[data-bloom]", { delay: .25, y: 90, rotation: (i) => i % 2 ? 8 : -8, opacity: 0, duration: 1.9, stagger: .12, ease: "power3.out" });
      // Words part in opposite directions while the seal turns over, as you scroll.
      gsap.timeline({ scrollTrigger: {
        trigger: "[data-hero]", start: "top top", end: "bottom top", scrub: 1.2,
      } })
        .to("[data-drift-left]", { xPercent: -14, ease: "none" }, 0)
        .to("[data-drift-right]", { xPercent: 14, ease: "none" }, 0)
        .to("[data-seal-scroll]", { rotationY: 155, rotationZ: 20, y: 65, ease: "none" }, 0);
      gsap.to("[data-bloom-drift]", { yPercent: (i) => i % 2 ? 14 : -12, ease: "none",
        scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "bottom top", scrub: 1.2 },
      });
      // The curtains part as the doorway comes into view.
      gsap.timeline({ scrollTrigger: {
        trigger: "[data-door]", start: wide ? "top 75%" : "top 80%", end: wide ? "center 55%" : "center 60%", scrub: 1,
      } })
        .fromTo("[data-curtain]", { scaleX: 2.02 }, { scaleX: 1, ease: "power1.inOut", duration: 1 }, 0)
        .fromTo("[data-design-back]", { y: 60, rotation: 0 }, { y: 0, rotation: -7, duration: .7 }, .35)
        .fromTo("[data-design-front]", { y: 90, rotation: 0 }, { y: 0, rotation: 4, duration: .7 }, .3);
      gsap.utils.toArray<HTMLElement>("[data-reveal-studio]").forEach((el) => {
        gsap.from(el, { y: 32, opacity: 0, duration: 1.2,
          scrollTrigger: { trigger: el, start: "top 93%", toggleActions: "play none none reverse" },
        });
      });
      gsap.fromTo("[data-small-photo]", { y: 35, rotation: 7 }, { y: -35, rotation: -5, ease: "none",
        scrollTrigger: { trigger: "[data-manifesto]", start: "top bottom", end: "bottom top", scrub: 1.5 },
      });
      gsap.fromTo("[data-closing-type]", { xPercent: -4 }, { xPercent: 4, ease: "none",
        scrollTrigger: { trigger: "[data-closing]", start: "top bottom", end: "bottom top", scrub: 1.8 },
      });
      let active = true;
      document.fonts.ready.then(() => { if (active) ScrollTrigger.refresh(); });
      return () => { active = false; };
    });
    return () => media.revert();
  }, { scope: root });

  return (
    <div ref={root} className={`${dearlyDisplay.variable} ${s.page}`}>
      <a className={s.skip} href="#main">Skip to content</a>
      <header className={s.header}>
        <a href="#how" className={s.headerLink}>How it works</a>
        <Link href="/" aria-label="Written Dearly home" className={s.brand}><BrandLogo className={s.brandLogo} /></Link>
        <Link href="/login" className={s.headerLink}>Log in</Link>
      </header>
      <main id="main">
        <section className={s.hero} data-hero aria-labelledby="hero-title">
          <div className={s.blooms} aria-hidden="true">
            {["hangLeft", "riseLeft", "hangRight", "riseRight"].map((name) => (
              <div key={name} className={s[name]} data-bloom-drift>
                <div data-bloom>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/brand/botanical-${name.startsWith("hang") ? "hang" : "rise"}.webp`} alt="" />
                </div>
              </div>
            ))}
          </div>
          <h1 id="hero-title" className={s.heroTitle} aria-label="For the love of a lifetime.">
            <span className={s.titleRow} aria-hidden="true"><span data-drift-left><span data-opening-line>For the</span></span></span>
            <span className={s.titleRow} aria-hidden="true">
              <span data-drift-right><span data-opening-line>Love</span></span>
              <span className={s.sealSpace}><span className={s.sealScroll} data-seal-scroll><span className={s.seal} data-seal-intro><span className={s.sealFace}><BrandLogo variant="mark" className={s.sealMark} /></span></span></span></span>
              <span data-drift-right><span data-opening-line>of</span></span>
            </span>
            <span className={s.titleRow} aria-hidden="true"><span data-drift-left><span data-opening-line>a lifetime</span></span></span>
          </h1>
          <div className={s.heroBottom} data-opening-detail>
            <p>Digital wedding invitations, <em>every bit as personal as paper.</em> With your guest list and replies in one place.</p>
            <Link href="/signup" className={[s.cta, s.ctaLight].join(" ")}>Create your invitation <Arrow /></Link>
          </div>
        </section>
        <section id="studio" className={s.studio} aria-labelledby="studio-title">
          <div className={s.room}>
            <div className={s.roomCopy} data-reveal-studio>
              <h2 id="studio-title">Wait until they open it</h2>
              <p>An embroidered envelope tied in silk, or a quiet view of the sea. Choose a design, then fill it with your names, photographs and music.</p>
            </div>
            <div className={s.doorway} data-door>
              <span className={s.lamp} aria-hidden="true" />
              <div className={s.door}>
                <figure className={s.designBack} data-design-back>
                  <Image src="/landing-index/design-coastal.webp" alt="The Coastal invitation on a phone: a framed card over a sea view, inviting guests to the wedding of Theo and Eleanor" width={780} height={1560} sizes="(max-width: 700px) 45vw, 260px" />
                </figure>
                <figure className={s.designFront} data-design-front>
                  <Image src="/landing-index/design-classic.webp" alt="The Classic invitation on a phone: embroidered flowers and a silk bow around the names Amelia and James" width={780} height={1560} sizes="(max-width: 700px) 45vw, 260px" />
                </figure>
                <span className={s.curtainLeft} data-curtain aria-hidden="true" />
                <span className={s.curtainRight} aria-hidden="true"><span data-curtain /></span>
              </div>
              <span className={s.lamp} aria-hidden="true" />
            </div>
          </div>
          <div className={s.manifesto} data-manifesto>
            <h2 className={s.manifestoHeading} data-reveal-studio>Some days deserve<br />more than <em>an invitation</em></h2>
            <div className={s.smallPhoto} data-small-photo><Image src="/landing-index/garden-walk.webp" alt="A couple walking through a garden on their wedding day" width={465} height={620} sizes="(max-width: 700px) 40vw, 18vw" /></div>
            <p className={s.manifestoText} data-reveal-studio>They deserve a feeling. A first glimpse of your world, a little anticipation, a reason to keep the date close.</p>
          </div>
        </section>
        <section id="how" className={s.how} aria-labelledby="how-title">
          <h2 id="how-title" data-reveal-studio>From first word <em>to first dance</em></h2>
          <ProcessSteps />
        </section>
        <section className={s.closing} data-closing aria-labelledby="closing-title">
          <h2 id="closing-title" data-closing-type>Yours, <em>Dearly</em></h2>
          <div className={s.closingBottom} data-reveal-studio><p>A beautiful beginning is only a few words away.</p><Link href="/signup" className={[s.cta, s.ctaLight].join(" ")}>Create your invitation <Arrow /></Link></div>
        </section>
      </main>
      <footer className={s.footer}><span>© {new Date().getFullYear()} Written Dearly</span><Link href="/login">Already have an account? <span>Log in</span></Link><a href="#main">Back to top <ArrowIcon direction="up" /></a></footer>
    </div>
  );
}
