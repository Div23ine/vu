import { Wrench } from 'lucide-react';
import { CountUp } from '../../_components/motion/count-up';
import '../_styles/products.css';

/**
 * Products hero — headline, dual CTAs (`#catalog` → the premium
 * grid, `#free-tools` → an earlier iteration's free-resources section) and the four-stat
 * glass strip. Server component; copy and stats verbatim.
 *
 * Redesign: the page's dark vault moment — same field, grid and horizon as
 * the other heroes, with a drifting "circuit dot" texture instead of the
 * radar: dotted rows that scroll slowly behind the copy. The four figures
 * count up once in view (`<CountUp>`). Copy, CTAs and stat labels are
 * unchanged.
 */

const HERO_STATS = [
  { label: 'Tools Shipped', value: 24, suffix: '', decimals: 0 },
  { label: 'Free Resources', value: 12, suffix: '', decimals: 0 },
  { label: 'Active Operators', value: 3180, suffix: '', decimals: 0 },
  { label: 'Mean Patch Time', value: 1.2, suffix: 's', decimals: 1 },
] as const;

export function ProductsHero() {
  return (
    <section className="vv-prod-hero" aria-labelledby="products-hero-heading">
      <div className="vv-prod-hero-bg" aria-hidden="true">
        <div className="vv-prod-dots" />
        <div className="vv-prod-hero-horizon" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 vv-prod-hero-inner">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <span className="hero-eyebrow hero-enter" style={{ animationDelay: '0.1s' }}>
            Tools · Automation · Documentation
          </span>
          <h1
            id="products-hero-heading"
            className="vv-headline hero-enter text-4xl sm:text-6xl md:text-7xl font-extrabold text-white tracking-tight leading-[1.1]"
            style={{ animationDelay: '0.25s' }}
          >
            Security Tooling Built For Operators
          </h1>
          <p
            className="hero-enter text-lg sm:text-xl text-slate-400 font-normal max-w-2xl mx-auto leading-relaxed"
            style={{ animationDelay: '0.45s' }}
          >
            Battle-tested penetration testing utilities, automation scripts and technical
            documentation — built by the team that maps Africa’s attack surfaces every day.
          </p>
          <div
            className="hero-enter flex flex-wrap items-center justify-center gap-3 pt-4"
            style={{ animationDelay: '0.6s' }}
          >
            <a href="#catalog" className="btn-get-started">
              Explore Catalog
            </a>
            <a href="#free-tools" className="vv-ghost-dark">
              <Wrench size={16} aria-hidden="true" />
              <span>Free Tools</span>
            </a>
          </div>
        </div>

        <div className="vv-stat-strip vv-prod-stats">
          {HERO_STATS.map((stat) => (
            <div key={stat.label} className="vv-stat">
              <span className="vv-stat-label">{stat.label}</span>
              <CountUp
                to={stat.value}
                suffix={stat.suffix}
                decimals={stat.decimals}
                className="vv-stat-value"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
