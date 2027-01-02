'use client';

/* eslint-disable @next/next/no-img-element -- team photographs are
  pre-optimised square crops served statically from
  public/images/contributors; a plain <img> keeps the reveal cards
  dependency-free (same convention as the home contributors section). */

import { Github, Linkedin } from 'lucide-react';
import { cn } from '@vunvault/lib';
import { TEAM_MEMBERS, type TeamBadge, type TeamMember } from '../_data/about-data';
import { useReveal } from './about-hero';
import '../_styles/about.css';

/**
 * Contributors & Core Team — the people and skill areas recorded in the team data.
 * VUNVAULT works as an online, collaborative company; this roster describes
 * the different contributors whose skills come together across its work.
 */

const BADGE_CLASS: Record<TeamBadge['variant'], string> = {
  brand: 'vv-team-badge--brand',
  plain: '',
  dark: 'vv-team-badge--dark',
};

function TeamCard({ member }: { member: TeamMember }) {
  const reveal = useReveal<HTMLElement>();
  return (
    <article ref={reveal.ref} className={cn('vv-team-card', reveal.className)}>
      <div className="vv-team-head">
        <div className="vv-team-avatar">
          <img
            src={member.photo}
            alt={`Portrait of ${member.name}`}
            width={640}
            height={640}
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="vv-team-id">
          <h3 className="vv-team-name">{member.name}</h3>
          <p className="vv-team-role">{member.role}</p>
        </div>
      </div>

      {member.badges && member.badges.length > 0 && (
        <div className="vv-team-badges">
          {member.badges.map((badge) => (
            <span key={badge.label} className={cn('vv-team-badge', BADGE_CLASS[badge.variant])}>
              {badge.label}
            </span>
          ))}
        </div>
      )}

      {member.bio && <p className="vv-team-bio">{member.bio}</p>}

      {member.skills && member.skills.length > 0 && (
        <div className="vv-team-skills">
          {member.skills.map((skill) => (
            <span key={skill} className="vv-team-skill">
              {skill}
            </span>
          ))}
        </div>
      )}

      <div className="vv-team-foot">
        <span className="vv-team-meta" aria-hidden="true">
          {member.meta ?? ''}
        </span>
        <div className="vv-team-socials">
          <a
            className="social-link"
            href="https://github.com/vunvault"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${member.name} on GitHub`}
          >
            <Github aria-hidden="true" />
          </a>
          <a
            className="social-link"
            href="https://www.linkedin.com/company/vunvault"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${member.name} on LinkedIn`}
          >
            <Linkedin aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function AboutTeam() {
  return (
    <section className="vv-section" id="contributors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-3xl space-y-4">
          <span className="vv-eyebrow">Our people &amp; skills</span>
          <h2 className="vv-h2">Different skills. One collaborative team.</h2>
          <p className="vv-body max-w-2xl">
            VUNVAULT is built by people who work together online and bring different strengths
            to the company. Our contributors span cybersecurity analysis, vulnerability
            assessment and penetration testing, threat research, security operations,
            offensive security, project coordination and marketing. The people involved in
            each engagement depend on its scope and the expertise it requires.
          </p>
        </div>

        <div className="vv-team-grid">
          {TEAM_MEMBERS.map((member) => (
            <TeamCard key={member.photo} member={member} />
          ))}
        </div>
      </div>
    </section>
  );
}
