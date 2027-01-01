/* eslint-disable @next/next/no-img-element -- avatars are pre-optimised 640px
  square crops served statically from public/images/contributors; a plain
  <img> keeps the section a dependency-free server component. */
import '../../_styles/home-end.css';

/**
 * Contributors section. Names, roles and photos are edited in the
 * CONTRIBUTORS array below; the /about team roster mirrors this list
 * and includes the longer skill and experience descriptions.
 */

export interface Contributor {
  name: string;
  role: string;
  photo: string;
}

export const CONTRIBUTORS: readonly Contributor[] = [
  {
    name: 'Esther',
    role: 'Cybersecurity and Digital Operations',
    photo: '/images/contributors/contributor-01.jpg',
  },
  {
    name: 'Bukenoya Natasha',
    role: 'Cybersecurity Analyst',
    photo: '/images/contributors/contributor-02.jpg',
  },
  {
    name: 'Jaymit Sarena',
    role: 'Security Analyst VAPT',
    photo: '/images/contributors/contributor-03.jpg',
  },
  {
    name: 'Raphunga Tshepiso',
    role: 'Research Analyst',
    photo: '/images/contributors/contributor-04.jpg',
  },
  {
    name: 'Daniel Okafor',
    role: 'Security and Project Coordinator',
    photo: '/images/contributors/contributor-05.jpg',
  },
  {
    name: 'Thuku Maina',
    role: 'Marketing Strategist and Social Media Manager',
    photo: '/images/contributors/contributor-06.jpg',
  },
  {
    name: 'Newton Mwatabu',
    role: 'SOC Analyst',
    photo: '/images/contributors/contributor-07.jpg',
  },
  {
    name: 'Inazamam Nizam',
    role: 'Offensive Security Specialist',
    photo: '/images/contributors/contributor-08.jpg',
  },
];

export function Contributors() {
  return (
    <section
      id="contributors"
      className="contributors py-14 md:py-20 border-t border-neutral-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="contributors-header">
          <div className="flex items-center gap-2">
            <span className="h-[2px] w-6 bg-cyan-600 rounded-full" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">
              OUR PEOPLE
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-neutral-900 tracking-tight leading-[1.15]">
            Different skills. One team.
          </h2>
          <p className="text-neutral-500 text-base sm:text-lg leading-relaxed max-w-2xl">
            VUNVAULT is built by a collaborative online team. Our contributors bring together
            cybersecurity analysis, VAPT, threat research, security operations, offensive
            security, project coordination and marketing. We bring the relevant skills
            together around the work each client needs.
          </p>
        </header>

        <div className="contributors-grid">
          {CONTRIBUTORS.map((contributor) => (
            <article key={contributor.photo} className="contributor-card circular">
              <div className="contributor-avatar-wrap">
                <img
                  className="contributor-avatar"
                  src={contributor.photo}
                  alt={`Portrait of ${contributor.name}`}
                  width={640}
                  height={640}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <h4 className="contributor-name">{contributor.name}</h4>
              <p className="contributor-role">{contributor.role}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
