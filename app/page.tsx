import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Captcha, { type BuiltTile } from "@/components/Captcha";
import EmailCheckbox from "@/components/EmailCheckbox";
import JsonLd from "@/components/JsonLd";
import ProjectTile from "@/components/ProjectTile";
import Route from "@/components/Route";
import SiteHeader from "@/components/SiteHeader";
import SocialLink from "@/components/SocialLink";
import Tick from "@/components/Tick";
import { siteConfig } from "@/config/site";
import { getExperiences } from "@/lib/experiences";
import { getProjectUrl, getPublicProjects } from "@/lib/projects";
import { getPersonSchema, getProfilePageSchema } from "@/lib/structuredData";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Projects that appear in the captcha, and which part of the artwork to crop to. */
const captchaProjects = [
  { id: "tekkerz", position: "50% 50%" },
  { id: "churroflow", position: "100% 50%" },
  { id: "quizzbuzz", position: "100% 50%" },
  { id: "dungeonmania", position: "50% 50%" },
  { id: "unswstreams", position: "100% 50%" },
];

const FEATURED_COUNT = 2;

function sectionAnalytics(id: string, label: string) {
  return {
    "data-analytics-view": "section_view",
    "data-analytics-key": id,
    // The sections are taller than most screens, so a high ratio would never be reached.
    "data-analytics-threshold": "0.2",
    "data-analytics-engaged": "section_engaged",
    "data-analytics-engaged-duration": "3500",
    "data-analytics-props": JSON.stringify({
      section_id: id,
      section_label: label,
      page_type: "home",
    }),
  };
}

export default function Home() {
  const projects = getPublicProjects();
  const built = captchaProjects.flatMap(({ id, position }): BuiltTile[] => {
    const project = projects.find((candidate) => candidate.id === id);
    return project
      ? [{ id, position, title: project.title, imageUrl: project.imageUrl, url: getProjectUrl(id) }]
      : [];
  });

  return (
    <main>
      <JsonLd data={getProfilePageSchema()} />
      <JsonLd data={getPersonSchema()} />

      <div className="hero" {...sectionAnalytics("home-hero", "Hero")}>
        <SiteHeader />
        <div className="hero-body wrap">
          <div className="hero-intro">
            <h1>
              Jeremy <br />
              Traini
            </h1>
            <p className="hero-job">
              Software engineer, full-time at{" "}
              <a
                href={siteConfig.employer.url}
                target="_blank"
                rel="noopener"
                data-analytics-click="profile_affiliation_click"
                data-analytics-props={JSON.stringify({ source: "home_hero", destination_label: "pearler" })}
              >
                <Image src="/images/timeline/pearler_logo.png" alt="" width={34} height={34} />
                Pearler
              </a>
            </p>
            <p className="hero-joke">
              Trust me, I’m not a robot. But I speak their language.
            </p>
            <p className="hero-links">
              <a
                href={`mailto:${siteConfig.email}?subject=${encodeURIComponent("Hello Jeremy!")}`}
                className="button"
                data-analytics-click="email_click"
                data-analytics-props={JSON.stringify({ source: "home_hero", intent: "contact_directly" })}
              >
                Email me
              </a>
              <SocialLink site="github" source="home_hero" />
              <SocialLink site="linkedin" source="home_hero" />
            </p>
          </div>
          <Captcha built={built} />
        </div>
      </div>

      <section id="timeline" className="sheet sheet-white" aria-labelledby="timeline-title" {...sectionAnalytics("timeline", "Timeline")}>
        <div className="wrap">
          <h2 id="timeline-title">Timeline</h2>
          <Route stops={getExperiences()} />

          <div className="study">
            <div>
              <Image src="/images/timeline/unsw_logo.png" alt="" width={489} height={510} sizes="96px" />
              <h3>Software Engineering and Commerce at UNSW</h3>
            </div>
            <ul>
              {siteConfig.awards.map((award) => {
                const [, title, year] = award.match(/^(.*) \(([^)]+)\)$/) ?? [null, award, ""];
                return (
                  <li key={award}>
                    <span>{title}</span>
                    <span>{year}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      <section id="work" className="sheet sheet-black" aria-labelledby="work-title" {...sectionAnalytics("work", "Work")}>
        <div className="wrap">
          <div className="section-head">
            <h2 id="work-title">Things I’ve built</h2>
            <Link href="/projects">See them as a list</Link>
          </div>
          <div className="projects-featured">
            {projects.slice(0, FEATURED_COUNT).map((project) => (
              <ProjectTile key={project.id} project={project} large />
            ))}
          </div>
          <div className="projects-grid">
            {projects.slice(FEATURED_COUNT).map((project) => (
              <ProjectTile key={project.id} project={project} />
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="sheet sheet-blue" aria-labelledby="contact-title" {...sectionAnalytics("contact", "Contact")}>
        <div className="wrap contact">
          <div>
            <h2 id="contact-title">Always up for a challenge</h2>
            <p>
              I’m full-time at Pearler these days, but I still like hearing about what other people are
              building. Let’s have a chat.
            </p>
            <EmailCheckbox />
            <p className="contact-links">
              <span>{siteConfig.email}</span>
              <SocialLink site="linkedin" source="contact" />
              <SocialLink site="github" source="contact" />
            </p>
          </div>
          <div className="contact-photo">
            <Image src="/images/me.jpg" alt="Jeremy Traini, smiling, outdoors" width={400} height={400} />
            <Tick />
          </div>
        </div>
      </section>
    </main>
  );
}
