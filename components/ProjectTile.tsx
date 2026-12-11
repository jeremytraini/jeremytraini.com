import Image from "next/image";
import Link from "next/link";
import { getProjectUrl, type Project } from "@/lib/projects";
import Tick from "./Tick";

export default function ProjectTile({ project, large = false }: { project: Project; large?: boolean }) {
  return (
    <article id={project.id} className={large ? "project project-large" : "project"}>
      <Link
        href={getProjectUrl(project.id)}
        data-analytics-click="project_open"
        data-analytics-view="project_view"
        data-analytics-props={JSON.stringify({
          project_id: project.id,
          project_title: project.title,
          source: large ? "home_featured" : "home_grid",
        })}
      >
        <span className="project-art">
          <Image
            src={project.imageUrl}
            alt=""
            fill
            sizes={large ? "(max-width: 760px) 100vw, 620px" : "(max-width: 760px) 100vw, 400px"}
          />
          <Tick />
        </span>
        <h3>{project.title}</h3>
      </Link>
      <p className="project-subtitle">{project.subtitle}</p>
      {large && <p className="project-description">{project.description}</p>}
    </article>
  );
}
