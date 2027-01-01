import Link from 'next/link';
import { FileText, Mail } from 'lucide-react';
import '../../_styles/home-end.css';

/**
 * Press and partnership enquiries. No publication logos, media features,
 * quotations or headquarters claims are shown unless independently verified.
 */
export function PressMedia() {
  return (
    <section id="press-media" className="py-14 md:py-20 bg-paper border-t border-neutral-200/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center gap-2">
          <span className="h-[2px] w-6 bg-cyan-600 rounded-full" />
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">
            PRESS, RESEARCH &amp; PARTNERSHIPS
          </span>
        </div>

        <div className="space-y-4 max-w-3xl">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-neutral-900 tracking-tight leading-[1.15]">
            Let’s talk about practical cybersecurity.
          </h2>
          <p className="text-neutral-600 text-base sm:text-lg leading-relaxed font-normal">
            For media enquiries, research discussions and potential partnerships, contact the
            VUNVAULT team. We can discuss application security, API risks, vulnerability
            assessment and the security challenges facing technology businesses.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-neutral-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="font-bold text-sm">Media and partnership enquiries</h4>
            <p className="text-xs text-neutral-400">
              Press contact: <code className="text-cyan-400 font-mono">press@vunvault.com</code>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="mailto:press@vunvault.com"
              className="bg-cyan-400 hover:bg-cyan-300 text-neutral-950 text-xs font-bold px-4 py-2.5 rounded-full transition-colors flex items-center gap-1.5"
            >
              <Mail size={14} aria-hidden="true" />
              <span>Contact the team</span>
            </a>
            <Link
              href="/contact?category=penetration_testing_request#contact-form"
              className="border border-white/25 hover:bg-white/10 text-white text-xs font-bold px-4 py-2.5 rounded-full transition-colors flex items-center gap-1.5"
            >
              <FileText size={14} aria-hidden="true" />
              <span>Discuss an assessment</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
