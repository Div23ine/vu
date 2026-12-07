import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { TEAM_MEMBERS } from './_data/about-data';
import AboutPage from './page';

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

/**
 * About page B tests .
 *
 * The team roster, the get-started band and the contact routing rails.
 */

describe('AboutTeam', () => {
  it('renders the full roster with photographs', () => {
    render(<AboutPage />);

    expect(screen.getByText('Contributors & Core Team')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'The people behind the defense.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Every engagement is staffed by the people below — not subcontracted, not anonymised behind a logo.',
      ),
    ).toBeInTheDocument();

    expect(TEAM_MEMBERS).toHaveLength(8);
    expect(document.querySelectorAll('article.vv-team-card')).toHaveLength(8);
    // The initials tiles are gone — every avatar is a photograph.
    expect(document.querySelectorAll('.vv-team-initials')).toHaveLength(0);

    for (const member of TEAM_MEMBERS) {
      const heading = screen.getByRole('heading', { name: member.name });
      const card = heading.closest('article.vv-team-card');
      if (card === null) throw new Error(`Team card for ${member.name} is missing.`);
      const within_ = within(card as HTMLElement);
      expect(within_.getByText(member.role)).toBeInTheDocument();
      expect(within_.getByRole('img')).toHaveAttribute('src', member.photo);

      // Optional sections render only when the member has the data. Bios are
      // matched by containment: the data carries a trailing space and card
      // text is normalised differently per node.
      const bio = card.querySelector('.vv-team-bio');
      if (member.bio) {
        expect(bio).not.toBeNull();
        expect(bio?.textContent).toContain(member.bio.trim());
      } else {
        expect(bio).toBeNull();
      }
      for (const badge of member.badges ?? []) {
        expect(within_.getByText(badge.label, { selector: '.vv-team-badge' })).toBeInTheDocument();
      }
      for (const skill of member.skills ?? []) {
        expect(within_.getByText(skill, { selector: '.vv-team-skill' })).toBeInTheDocument();
      }
      if (member.meta) {
        expect(within_.getByText(member.meta, { selector: '.vv-team-meta' })).toBeInTheDocument();
      }
    }
  });
});
