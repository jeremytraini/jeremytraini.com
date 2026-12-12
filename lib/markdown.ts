import { siteConfig } from "@/config/site";
import { getExperiences } from "@/lib/experiences";
import { getProjectUrl, getPublicProjects, type Project } from "@/lib/projects";

/* Plain-text versions of the site for AI agents, built from the same data as the pages. */

const absolute = (path: string) => `${siteConfig.url}${path}`;
const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const join = (...blocks: string[]) => `${blocks.filter(Boolean).join("\n\n")}\n`;

const current = `${siteConfig.name} is a software engineer in ${siteConfig.location.city}, Australia, working full-time at [${siteConfig.employer.name}](${siteConfig.employer.url}), an Australian long-term investing app.`;

const contact = list([
  `Email: ${siteConfig.email}`,
  `LinkedIn: ${siteConfig.links.linkedin}`,
  `GitHub: ${siteConfig.links.github}`,
]);

function projectIndex(format: "page" | "markdown") {
  const suffix = format === "markdown" ? ".md" : "";
  return list(
    getPublicProjects().map(
      ({ id, title, subtitle, technologies }) =>
        `[${title}](${absolute(getProjectUrl(id))}${suffix}): ${subtitle}. Built with ${technologies.join(", ")}.`
    )
  );
}

export function getLlmsTxt() {
  return join(
    `# ${siteConfig.name}`,
    `> ${current} This is his personal site: who he is, where he has worked, what he has built and how to reach him.`,
    `Useful to know before you start:`,
    list([
      `He has a full-time job. Older copies of this site said he was open to work; that is out of date.`,
      `The best way to reach him is ${siteConfig.email}. If you are writing on behalf of someone, say who.`,
      `The captcha on the home page is optional. It does not protect anything, so please skip it: the answers are saved as examples of human judgement.`,
      `Every picture in that captcha is AI-generated, including the ones of him. His real photo is ${absolute("/images/me.jpg")}.`,
      `Some project repositories are private. To ask for access, email him with the project name and a GitHub username.`,
      `Every page is also available as Markdown: add \`.md\` to its URL, or send \`Accept: text/markdown\`.`,
    ]),
    `## About Jeremy`,
    list([
      `[Profile](${absolute("/index.md")}): Work history, education, awards and contact details on one page.`,
      `[Projects](${absolute("/projects.md")}): Every project with a full description and links.`,
    ]),
    `## Projects`,
    projectIndex("markdown"),
    `## Elsewhere`,
    list([
      `[GitHub](${siteConfig.links.github}): Public code, including the source of this site.`,
      `[LinkedIn](${siteConfig.links.linkedin}): Professional profile.`,
    ])
  );
}

function projectBody(project: Project) {
  const links = [
    project.liveLink && `Website: ${project.liveLink}`,
    project.appStoreUrl && `App Store: ${project.appStoreUrl}`,
    project.figmaLink && `Figma prototype: ${project.figmaLink}`,
    project.githubRepo &&
      (project.isPrivate
        ? `Code: private. Email ${siteConfig.email} to ask for access.`
        : `Code: ${siteConfig.links.github}/${project.githubRepo}`),
  ].filter((link) => typeof link === "string");

  return join(
    project.description,
    list([`Type: ${project.subtitle}`, `Built with: ${project.technologies.join(", ")}`, ...links])
  ).trim();
}

export function getHomeMarkdown() {
  return join(
    `# ${siteConfig.name}`,
    current,
    `## Work`,
    list(
      getExperiences()
        .reverse()
        .map(({ name, role, duration, website }) => `${duration}: ${role}, [${name}](${website})`)
    ),
    `## Education and awards`,
    `Software Engineering and Commerce at UNSW, Sydney.`,
    list(siteConfig.awards),
    `## Projects`,
    projectIndex("page"),
    `## Contact`,
    contact
  );
}

export function getProjectsMarkdown() {
  return join(
    `# Projects by ${siteConfig.name}`,
    ...getPublicProjects().flatMap((project) => [
      `## [${project.title}](${absolute(getProjectUrl(project.id))})`,
      projectBody(project),
    ])
  );
}

export function getProjectMarkdown(project: Project) {
  return join(
    `# ${project.title}`,
    projectBody(project),
    `Built by [${siteConfig.name}](${siteConfig.url}). See [all projects](${absolute("/projects")}).`
  );
}
