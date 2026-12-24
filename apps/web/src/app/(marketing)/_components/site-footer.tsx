'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUp } from 'lucide-react';
import { cn } from '@vunvault/lib';
import { REVEAL_STAGGER_MS, Reveal } from '../../../components/motion/reveal';
import {
  FOOTER_BOTTOM_LINKS,
  FOOTER_COPYRIGHT,
  VARIANT_COLUMNS,
  variantForPathname,
  type FooterVariant,
} from './footer-data';

/* Same reasoning as the header's brand block: the operator's static SVG,
 * pixel-identical design markup, `next/image` refuses SVGs by default. */
/* eslint-disable @next/next/no-img-element */

/**
 * Marketing footer .
 *
 * `variant` picks one of the four design link sets; when the layout renders
 * `<SiteFooter />` bare, the variant is derived from the current route
 * (`variantForPathname`). The `contact` variant is the dark one
 * (`bg-dark text-white`, `border-t border-white/10`); the quick-links bottom
 * row and the copyright line exist on every variant.
 *
 * Labels without a destination stay `<button type="button">`, exactly as
 * in the design.
 *
 * Frontend redesign Task 6 (docs/frontend-redesign/): the brand column, the
 * four link columns and the bottom bar ride the shared `Reveal` primitive
 * with the `REVEAL_STAGGER_MS` stagger — the staggered footer-entrance
 * pattern from the MotionSites lumina-footer spec (`opacity + y` ease-out,
 * mapped onto the repo's existing reveal system instead of a second motion
 * vocabulary). Column links gain a quiet 2 px slide on hover (transform
 * only, the drawer's arrow-slide vocabulary). No-JS: `Reveal` ships no
 * hidden state server-side, so the footer is fully visible; under reduced
 * motion nothing arms. Every label, href, heading and button contract is
 * unchanged.
 */

export interface SiteFooterProps {
  variant?: FooterVariant;
}

export function SiteFooter({ variant }: SiteFooterProps) {
  const pathname = usePathname() ?? '/';
  const effective = variant ?? variantForPathname(pathname);
  const columns = VARIANT_COLUMNS[effective];
  const dark = effective === 'contact';

  const linkHover = dark ? 'hover:text-white' : 'hover:text-neutral-900';
  const headingColor = dark ? 'text-white' : 'text-neutral-900';
  const bodyColor = dark ? 'text-white/60' : 'text-neutral-500';

  const scrollToTop = () => {
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <footer
      className={cn(
        'mt-20 border-t',
        dark
          ? 'border-white/10 bg-dark text-white'
          : 'border-neutral-200/80 bg-paper text-neutral-800',
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          <Reveal className="md:col-span-4 space-y-4">
            <Link href="/" className="flex items-center gap-3" aria-label="VUNVAULT home">
              <span className="w-9 h-9 rounded-xl bg-black flex items-center justify-center shrink-0 shadow-xs">
                <img src="/brand/logo.svg" alt="VUNVAULT" className="w-6 h-6 object-contain" />
              </span>
              <span
                className={cn(
                  'font-extrabold text-2xl tracking-wider',
                  dark ? 'text-white' : 'text-neutral-900',
                )}
              >
                VUNVAULT
              </span>
            </Link>
            <p className={cn('text-sm max-w-sm leading-relaxed', bodyColor)}>
              Africa-rooted, worldwide penetration testing, vulnerability assessments and
              cybersecurity education.
            </p>
            <div className="pt-2 flex items-center gap-3">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full font-medium',
                  dark ? 'bg-white/10 text-white/80' : 'text-neutral-600 bg-neutral-200/60',
                )}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                System Operational
              </span>
            </div>
          </Reveal>

          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
            {columns.map((column, index) => (
              <Reveal
                key={column.title}
                className="space-y-3.5"
                delay={REVEAL_STAGGER_MS * (index + 1)}
              >
                <h4 className={cn('text-xs font-bold tracking-wider uppercase', headingColor)}>
                  {column.title}
                </h4>
                <ul className={cn('space-y-2 text-sm', bodyColor)}>
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.href !== undefined ? (
                        <Link
                          href={link.href}
                          className={cn(
                            'inline-block transition-all hover:translate-x-0.5',
                            linkHover,
                          )}
                        >
                          {link.label}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className={cn(
                            'text-left cursor-pointer transition-all hover:translate-x-0.5',
                            linkHover,
                          )}
                        >
                          {link.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={REVEAL_STAGGER_MS * 5}>
          <div
            className={cn(
              'mt-16 pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs',
              dark ? 'border-white/10 text-white/60' : 'border-neutral-200/80 text-neutral-500',
            )}
          >
            <div>{FOOTER_COPYRIGHT}</div>
            <div className="flex items-center gap-6">
              {FOOTER_BOTTOM_LINKS.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn('transition-colors', linkHover)}
                >
                  {link.label}
                </Link>
              ))}
              <button type="button" className={cn('transition-colors cursor-pointer', linkHover)}>
                Contact
              </button>
              <button
                type="button"
                onClick={scrollToTop}
                className={cn(
                  'p-1.5 rounded-full transition-colors cursor-pointer ml-2',
                  dark
                    ? 'hover:bg-white/10 text-white/70'
                    : 'hover:bg-neutral-200/60 text-neutral-600',
                )}
                aria-label="Scroll to top"
              >
                <ArrowUp size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </footer>
  );
}
