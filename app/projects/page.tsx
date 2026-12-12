import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import SiteHeader from "@/components/SiteHeader";
import { getProjectUrl, getPublicProjects } from "@/lib/projects";
import { getProjectsCollectionSchema } from "@/lib/structuredData";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Software projects and product work from Jeremy Traini across web, mobile, analytics and platform engineering.",
  alternates: { canonical: "/projects", types: { "text/markdown": "/projects.md" } },
};

export default function ProjectsPage() {
  const projects = getPublicProjects();

  return (
    <>
      <JsonLd data={getProjectsCollectionSchema(projects)} />
      <div className="page-top">
        <SiteHeader />
        <div className="wrap">
          <h1>Projects</h1>
        </div>
      </div>
      <main className="sheet sheet-white">
        <ul className="index wrap">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                href={getProjectUrl(project.id)}
                data-analytics-click="project_open"
                data-analytics-view="project_view"
                data-analytics-props={JSON.stringify({
                  project_id: project.id,
                  project_title: project.title,
                  source: "projects_archive",
                })}
              >
                <span className="index-art">
                  <Image src={project.imageUrl} alt="" fill sizes="(max-width: 760px) 40vw, 240px" />
                </span>
                <span className="index-name">
                  <strong>{project.title}</strong>
                  <span>{project.subtitle}</span>
                </span>
                <span className="index-tech">{project.technologies.join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
