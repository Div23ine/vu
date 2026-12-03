'use client';

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { CategoryPills, type CategoryPillValue } from './category-pills';
import '../_styles/blog.css';

/**
 * Blog hero — eyebrow, title, the debounced search and the result
 * counter. The search input keeps a local value and propagates it 250 ms
 * after the last keystroke (the spec's debounce), so typing never
 * request-storms the API.
 *
 * Redesign: the page's dark vault moment, with a signal-feed texture —
 * faint mono scanlines drifting behind the copy (`.vv-blog-signal`). The
 * search field and counter restyle to the dark field; the debounce, the
 * pills and the counter's live region are untouched.
 */

export interface BlogHeroProps {
  /** `total` from the list query — rendered in the live counter. */
  total: number;
  query: string;
  onQueryChange(q: string): void;
  category: CategoryPillValue;
  onCategoryChange(category: CategoryPillValue): void;
}

export function BlogHero({
  total,
  query,
  onQueryChange,
  category,
  onCategoryChange,
}: BlogHeroProps) {
  const [value, setValue] = useState(query);

  useEffect(() => {
    const timer = setTimeout(() => onQueryChange(value), 250);
    return () => clearTimeout(timer);
  }, [value, onQueryChange]);

  return (
    <section className="vv-blog-hero" aria-labelledby="blog-hero-heading">
      <div className="vv-blog-hero-bg" aria-hidden="true">
        <div className="vv-blog-signal" />
        <div className="vv-blog-hero-horizon" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 vv-blog-hero-inner">
        <span className="hero-eyebrow hero-enter" style={{ animationDelay: '0.1s' }}>
          Threat Intelligence · Field Reports
        </span>
        <h1
          id="blog-hero-heading"
          className="vv-blog-title hero-enter"
          style={{ animationDelay: '0.25s' }}
        >
          News &amp; Threat Reports
        </h1>
        <p className="vv-blog-sub hero-enter" style={{ animationDelay: '0.4s' }}>
          CVE analysis, incident-response field notes and defensive engineering from the VUNVAULT
          sensor network — written for the people who have to act on it.
        </p>

        <div className="vv-blog-controls hero-enter" style={{ animationDelay: '0.55s' }}>
          <label className="vv-blog-search" aria-label="Search reports">
            <Search size={18} aria-hidden="true" />
            <input
              id="vv-blog-search"
              type="search"
              placeholder="Search reports, CVEs, vendors, categories…"
              autoComplete="off"
              aria-label="Search reports"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </label>
          <div className="vv-blog-counter" id="vv-blog-counter" aria-live="polite">
            Showing {total} reports
          </div>
        </div>

        <div className="hero-enter" style={{ animationDelay: '0.7s' }}>
          <CategoryPills active={category} onSelect={onCategoryChange} />
        </div>
      </div>
    </section>
  );
}
