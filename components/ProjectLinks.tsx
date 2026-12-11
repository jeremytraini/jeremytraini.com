import { siteConfig } from "@/config/site";
import type { Project } from "@/lib/projects";

function accessRequestUrl(project: Project) {
  const subject = "Requesting access to a repository";
  const body = `Hi Jeremy,\n\nI would like to request access to the "${project.title}" repository.\n\nMy GitHub username is: \n\nThank you!`;
  return `mailto:${siteConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function ProjectLinks({ project }: { project: Project }) {
  const links = [
    project.liveLink && { label: "Visit the site", intent: "view_live_project", href: project.liveLink },
    project.appStoreUrl && { label: "Get it on the App Store", intent: "view_app_listing", href: project.appStoreUrl },
    project.figmaLink && { label: "Open the Figma prototype", intent: "view_design", href: project.figmaLink },
    project.githubRepo &&
      (project.isPrivate
        ? { label: "Email me for access to the code", intent: "request_private_repo_access", href: accessRequestUrl(project) }
        : { label: "Read the code on GitHub", intent: "view_source_code", href: `${siteConfig.links.github}/${project.githubRepo}` }),
  ].filter((link) => typeof link === "object");

  if (links.length === 0) return null;

  return (
    <ul className="project-links">
      {links.map(({ label, intent, href }) => (
        <li key={intent}>
          <a
            href={href}
            {...(href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener" })}
            data-analytics-click="project_action_click"
            data-analytics-props={JSON.stringify({
              intent,
              destination_url: href.startsWith("mailto:") ? "mailto" : href,
              project_id: project.id,
              project_title: project.title,
              surface: "project_detail",
            })}
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
