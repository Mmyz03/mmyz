import type { ProjectName } from "./data";
import { work } from "./work";
import Artwork from "./Artwork";
import "./showcase.css";

export default function Showcase({ name }: { name: ProjectName }) {
  const project = work[name];
  const images = project.shots?.map(([file, caption, width, height], index) => (
    <figure key={file}>
      <a
        target="_blank"
        rel="noopener noreferrer"
        href={"/" + file + ".webp"}
        aria-label={"Open full-size image of " + caption}
      >
        <img
          alt={caption}
          width={width}
          height={height}
          src={"/" + file + ".webp"}
          loading={index ? "lazy" : "eager"}
          decoding="async"
        />
      </a>
      <figcaption>
        {caption} <span aria-hidden="true">↗</span>
      </figcaption>
    </figure>
  ));
  const illustration = project.art && <Artwork art={project.art} />;
  return (
    <div className="caseDetails">
      <div className="caseIntro">
        <small>{project.category}</small>
        <p>{project.intro}</p>
      </div>
      {images?.[0] ?? illustration}
      <div className="chapter">
        <h3>Overview</h3>
        <p>{project.overview}</p>
      </div>
      {images?.[1] ?? (images && illustration)}
      <div className="chapter">
        <h3>Key features</h3>
        <dl>
          {project.features.map(([term, copy]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{copy}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="chapter">
        <h3>Technologies</h3>
        <dl className="toolList">
          {Object.entries(project.tools).map(([group, tools]) => (
            <div key={group}>
              <dt>{group}</dt>
              <dd>{tools}</dd>
            </div>
          ))}
        </dl>
      </div>
      {project.role && (
        <div className="chapter">
          <h3>My role</h3>
          <p>{project.role}</p>
        </div>
      )}
      <div className="chapter">
        <h3>Project links</h3>
        <div className="actions">
          <a
            href={"https://github.com/" + project.repo}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub Repository ↗
          </a>
          {project.live && (
            <a href={project.live} target="_blank" rel="noopener noreferrer">
              Live Demo ↗
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
