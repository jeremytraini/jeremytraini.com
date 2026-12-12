import { siteConfig } from "@/config/site";
import { getHomeMarkdown, getProjectMarkdown, getProjectsMarkdown } from "@/lib/markdown";
import { getProjectBySlug, getPublicProjects } from "@/lib/projects";

/* Markdown versions of the pages. next.config.js maps the public URLs here. */

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [
    { path: [] },
    { path: ["projects"] },
    ...getPublicProjects().map(({ id }) => ({ path: ["projects", id] })),
  ];
}

function render(path: string[]) {
  if (path.length === 0) return getHomeMarkdown();
  if (path.length === 1) return getProjectsMarkdown();
  const project = getProjectBySlug(path[1]);
  return project && getProjectMarkdown(project);
}

export async function GET(_request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  const body = render(path);

  if (!body) return new Response("Not found\n", { status: 404 });

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${siteConfig.url}/${path.join("/")}>; rel="canonical", </llms.txt>; rel="describedby"`,
      Vary: "Accept",
    },
  });
}
