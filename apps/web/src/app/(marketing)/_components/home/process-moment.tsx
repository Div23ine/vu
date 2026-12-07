'use client';

import { useEffect, useRef } from 'react';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * How an engagement runs — the home page's one scroll moment.
 *
 * Four chapters, each its own full row; a rail pinned beside them carries the
 * section title and a meter whose active step tracks the chapter in view. The
 * rail pins with `position: sticky` inside its own section — the page scrolls
 * natively, nothing is jacked. An IntersectionObserver toggles one active
 * step at a time, and it is reversible by design: scroll back and the meter
 * walks back with you.
 *
 * Reduced motion and no-JS visitors see the same finished composition — the
 * chapters are static rows and the meter simply shows its first step active.
 * The meter is decorative (aria-hidden); the chapter numbering is the real
 * navigation aid.
 */

export interface Chapter {
  num: string;
  title: string;
  body: string;
  meta: string;
}

export const ENGAGEMENT_CHAPTERS: readonly Chapter[] = [
  {
    num: '01',
    title: 'Scope and rules, in writing',
    body: 'Before anything touches your estate, we agree the systems in scope, the methods allowed, the windows and the contacts on both sides. You get the scope and the rules of engagement as documents you can forward to your board or your regulator.',
    meta: 'Deliverable · signed scope & rules of engagement',
  },
  {
    num: '02',
    title: 'Attack and evidence',
    body: 'The team runs the engagement the way an attacker would: external and internal reconnaissance, exploitation, privilege movement — manual testing first, automated tooling second. Every finding is reproduced and captured as evidence before it becomes a line in the report.',
    meta: 'Deliverable · evidence log, verified findings only',
  },
  {
    num: '03',
    title: 'Report and priorities',
    body: 'The report ranks what actually matters: severity, exploitability, business impact and the exact remediation steps. It lands encrypted, with the technical detail your engineers need and an executive summary your leadership can act on.',
    meta: 'Deliverable · prioritised remediation plan',
  },
  {
    num: '04',
    title: 'Re-test and close',
    body: 'Fixes go in on your schedule; we re-test the fixed findings inside the included re-test window and confirm each one. The engagement closes with a call from the assessor who did the work — not a salesperson.',
    meta: 'Deliverable · closing call & re-test confirmation',
  },
];

export function ProcessMoment() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const meterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const meter = meterRef.current;
    if (section === null || meter === null) return;

    const steps = Array.from(meter.querySelectorAll<HTMLElement>('[data-step]'));
    const chapters = Array.from(section.querySelectorAll<HTMLElement>('[data-chapter]'));
    if (steps.length === 0 || chapters.length === 0) return;

    const setActive = (index: number) => {
      steps.forEach((step, i) => {
        step.classList.toggle('is-active', i === index);
      });
      // Every chapter the visitor has passed stays read — reversible by design.
      chapters.forEach((chapter, i) => {
        chapter.classList.toggle('is-read', i <= index);
      });
    };

    // jsdom (and very old browsers) have no IntersectionObserver: the meter
    // then simply stays on its first step — the chapters are plain rows and
    // never depend on the observer to be readable.
    if (typeof IntersectionObserver === 'undefined') {
      chapters.forEach((chapter) => chapter.classList.add('is-read'));
      return () => chapters.forEach((chapter) => chapter.classList.remove('is-read'));
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idx = chapters.indexOf(entry.target as HTMLElement);
          if (idx >= 0) setActive(idx);
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    );
    chapters.forEach((chapter) => observer.observe(chapter));

    return () => {
      observer.disconnect();
      chapters.forEach((chapter) => chapter.classList.remove('is-read'));
    };
  }, []);

  return (
    <section
      className="gx-section gx-moment vv-process-scene"
      id="process"
      ref={sectionRef}
      aria-labelledby="process-heading"
    >
      <div className="vv-helix" aria-hidden="true">
        <svg viewBox="0 0 240 720" preserveAspectRatio="none" focusable="false">
          <path
            className="vv-helix-path vv-helix-path--a"
            d="M120,0 C60,90 180,150 120,240 C60,330 180,390 120,480 C60,570 180,630 120,720"
          />
          <path
            className="vv-helix-path vv-helix-path--b"
            d="M120,0 C180,90 60,150 120,240 C180,330 60,390 120,480 C180,570 60,630 120,720"
          />
          <line className="vv-helix-axis" x1="120" y1="0" x2="120" y2="720" />
        </svg>
      </div>
      <div className="gx-wrap gx-moment-grid">
        <div className="gx-moment-rail">
          <p className="gx-eyebrow">Inside an engagement</p>
          <h2 id="process-heading" className="gx-h2">
            How an engagement runs
          </h2>
          <p className="gx-body">
            The same shape every time — scoped, evidenced, reported and closed. This is what you are
            buying, end to end.
          </p>
          <div className="gx-meter" ref={meterRef} aria-hidden="true">
            {ENGAGEMENT_CHAPTERS.map((chapter, index) => (
              <span
                key={chapter.num}
                className={`gx-meter-step ${index === 0 ? 'is-active' : ''}`}
                data-step
              >
                {chapter.num}
              </span>
            ))}
          </div>
        </div>

        <div className="gx-moment-chapters">
          {ENGAGEMENT_CHAPTERS.map((chapter) => (
            <article className="gx-chapter" data-chapter key={chapter.num}>
              <span className="gx-chapter-num">{chapter.num}</span>
              <h3>{chapter.title}</h3>
              <p>{chapter.body}</p>
              <p className="gx-mono gx-chapter-meta">{chapter.meta}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
