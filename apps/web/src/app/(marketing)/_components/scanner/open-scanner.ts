'use client';

/**
 * Opens the Free Security Scan dialog.
 *
 * The dialog instance is mounted once by the marketing layout; every opener —
 * this helper, footer links and any `data-vv-open-scanner` element — flips the
 * same store through the `vunvault:open-scanner` window event. Keeping the
 * event as the single contract means no opener needs to import the dialog
 * store directly, and keyboard users get the same path as pointer users.
 */
export const SCANNER_EVENT = 'vunvault:open-scanner';

export function openScanner(): void {
  window.dispatchEvent(new CustomEvent(SCANNER_EVENT));
}
