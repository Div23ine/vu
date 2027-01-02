import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ContactCards } from './_components/contact-cards';
import { ContactForm } from './_components/contact-form';
import { ContactHero } from './_components/contact-hero';

/**
 * `/contact` — hero → secure request form and direct contact channels.
 * The marketing layout supplies the shared site chrome.
 */

export const metadata: Metadata = {
  title: 'Contact VUNVAULT',
  description:
    'Contact VUNVAULT’s distributed team for scoping discussions, security assessment enquiries, press or responsible disclosures.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <>
      <ContactHero />
      <section id="contact" className="py-10 md:py-14 bg-paper border-t border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="vv-contact-grid">
            <Suspense fallback={null}>
              <ContactForm />
            </Suspense>
            <ContactCards />
          </div>
        </div>
      </section>
    </>
  );
}
