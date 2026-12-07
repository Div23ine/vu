import { Instrument_Sans, JetBrains_Mono, Sora } from 'next/font/google';

/**
 * Self-hosted faces, loaded through `next/font`.
 *
 * `next/font` downloads each face at build time and serves it from the app's
 * own origin, so no visitor's browser ever talks to a font CDN — one fewer
 * third party seeing every client's IP address, which matters more than usual
 * for a platform whose product is not being watched.
 *
 * The second-generation public identity carries three fixed jobs:
 *
 * - Sora — the display voice (`--font-sora`, remapped onto Tailwind's
 *   `--font-display` in `globals.css`): headlines, section titles and the
 *   wordmark. Geometric construction, tight tracking, never bold-and-big.
 * - Instrument Sans — the editorial voice (`--font-instrument`, remapped onto
 *   `--font-sans`): body copy, navigation, forms.
 * - JetBrains Mono — the technical voice (`--font-jbmono`, remapped onto
 *   `--font-mono`): eyebrows, telemetry, metrics and terminal copy.
 *
 * All three are variable fonts, so no weight list is needed. `display: "swap"`
 * keeps text visible during the swap.
 */
export const sora = Sora({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sora',
});

export const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-instrument',
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jbmono',
});
