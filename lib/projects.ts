import projects from "@/data/projects.yaml";

interface ProjectEntry {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  technologies: string[];
  media: { image: { src: string } };
  repository?: { name?: string; private?: boolean };
  links?: { live?: string; figma?: string; appStore?: string };
  visibility?: { listed?: boolean };
}

function normalizeProject(entry: ProjectEntry) {
  return {
    id: entry.id,
    title: entry.title,
    subtitle: entry.subtitle,
    description: entry.description,
    technologies: entry.technologies,
    imageUrl: entry.media.image.src,
    githubRepo: entry.repository?.name,
    isPrivate: entry.repository?.private ?? false,
    liveLink: entry.links?.live,
    figmaLink: entry.links?.figma,
    appStoreUrl: entry.links?.appStore,
    hidden: entry.visibility?.listed === false,
  };
}

export type Project = ReturnType<typeof normalizeProject>;

export function getAllProjects() {
  return (projects as ProjectEntry[]).map(normalizeProject);
}

export function getPublicProjects() {
  return getAllProjects().filter((project) => !project.hidden);
}

export function getProjectBySlug(slug: string) {
  return getPublicProjects().find((project) => project.id === slug) || null;
}

export function getProjectUrl(slug: string) {
  return `/projects/${slug}`;
}
