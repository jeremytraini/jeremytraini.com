import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import ProjectLinks from "@/components/ProjectLinks";
import SiteHeader from "@/components/SiteHeader";
import { siteConfig } from "@/config/site";
import { getProjectBySlug, getProjectUrl, getPublicProjects } from "@/lib/projects";
import { getBreadcrumbSchema, getProjectSchema } from "@/lib/structuredData";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getPublicProjects().map((project) => ({ slug: project.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const project = getProjectBySlug((await params).slug);

  if (!project) return { title: "Project not found" };

  const { title, description, imageUrl } = project;
  const socialTitle = `${title} | ${siteConfig.name}`;

  return {
    title,
    description,
    alternates: {
      canonical: getProjectUrl(project.id),
      types: { "text/markdown": `${getProjectUrl(project.id)}.md` },
    },
    openGraph: {
      title: socialTitle,
      description,
      url: `${siteConfig.url}${getProjectUrl(project.id)}`,
      images: [{ url: imageUrl, width: 2560, height: 1280, alt: `${title} preview` }],
    },
    twitter: { card: "summary_large_image", title: socialTitle, description, images: [imageUrl] },
  };
}

export default async function ProjectPage({ params }: PageProps) {
  const project = getProjectBySlug((await params).slug);

  if (!project) notFound();

  const projects = getPublicProjects();
  const next = projects[(projects.findIndex(({ id }) => id === project.id) + 1) % projects.length];

  return (
    <>
      <JsonLd data={getBreadcrumbSchema(project)} />
      <JsonLd data={getProjectSchema(project)} />
      <div
        className="page-top"
        data-analytics-view="project_detail_view"
        data-analytics-key={`project-detail-${project.id}`}
        data-analytics-threshold="0.25"
        data-analytics-props={JSON.stringify({
          project_id: project.id,
          project_title: project.title,
          page_type: "project_detail",
        })}
      >
        <SiteHeader />
        <div className="wrap">
          <Link href="/projects" className="back">All projects</Link>
          <h1>{project.title}</h1>
          <p className="page-subtitle">{project.subtitle}</p>
        </div>
      </div>
      <main className="sheet sheet-white project-page">
        <div className="wrap">
          <div className="project-hero">
            <Image
              src={project.imageUrl}
              alt={`Artwork for ${project.title}`}
              fill
              preload
              sizes="(max-width: 1240px) 100vw, 1240px"
            />
          </div>
          <div className="project-body">
            <p>{project.description}</p>
            <div>
              <h2>Built with</h2>
              <p>{project.technologies.join(", ")}</p>
              <ProjectLinks project={project} />
            </div>
          </div>
          <Link href={getProjectUrl(next.id)} className="next-project">
            <span>Next project</span>
            <strong>{next.title}</strong>
          </Link>
        </div>
      </main>
    </>
  );
}
