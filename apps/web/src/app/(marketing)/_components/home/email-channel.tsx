'use client';

import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';

/**
 * Cloudflare Email Address Obfuscation rewrites literal email addresses in
 * server HTML before React hydrates. Render a stable placeholder on the
 * server, then reveal the real mailto destination after hydration.
 */
export function EmailChannel() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return (
    <a
      className="gx-card gx-channel gx-card--link"
      href={ready ? 'mailto:support@vunvault.com' : undefined}
      aria-label={ready ? 'Email VUNVAULT at info@vunvault.com' : 'Email VUNVAULT'}
    >
      <span className="gx-channel-tile" aria-hidden="true">
        <Mail size={19} />
      </span>
      <span>
        <span className="gx-mono">EMAIL</span>
        <span className="gx-channel-value">{ready ? 'info@vunvault.com' : 'Contact by email'}</span>
      </span>
    </a>
  );
}
