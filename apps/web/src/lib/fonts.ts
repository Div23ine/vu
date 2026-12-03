import { Inter, JetBrains_Mono } from 'next/font/google';

/**
 * Self-hosted faces, loaded through `next/font`.
 *
 * `next/font` downloads each face at build time and serves it from the app's
 * own origin, so no visitor's browser ever talks to a font CDN — one fewer
 * third party seeing every client's IP address, which matters more than usual
 * for a platform whose product is not being watched.
 *
 * - Inter: the UI and editorial voice, exposed as `--font-inter` and remapped
 *   onto Tailwind's `--font-sans` in `globals.css`.
 * - JetBrains Mono: the technical voice — eyebrows, telemetry, metrics and
 *   terminal copy — exposed as `--font-jbmono` and remapped onto `--font-mono`.
 *   It replaces the generic `ui-monospace` stack so mono accents render with
 *   the same weight and rhythm on every platform.
 *
 * Both are variable fonts, so no weight list is needed. `display: "swap"`
 * keeps text visible during the swap.
 */
export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jbmono',
});
