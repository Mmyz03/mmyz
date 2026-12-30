import type { ProjectName } from "./data";
import { work } from "./work";
import "./showcase.css";

export default function Showcase({ name }: { name: ProjectName }) {
  const project = work[name];
  const images = project.visuals.map(
    ([file, caption, width, height, previewWidth], index) => {
      const src = "/" + file + ".webp";
      return (
        <figure key={file}>
          <img
            alt={caption}
            width={width}
            height={height}
            src={src}
            srcSet={
              previewWidth
                ? `/${file}-${previewWidth}.webp ${previewWidth}w, ${src} ${width}w`
                : undefined
            }
            sizes={previewWidth ? "min(87vw, 1440px)" : undefined}
            loading={index ? "lazy" : "eager"}
            decoding="async"
          />
          <figcaption>{caption}</figcaption>
        </figure>
      );
    },
  );
  return (
    <div className="caseDetails">
      <div className="caseIntro">
        <small>{project.category}</small>
        <p>{project.intro}</p>
      </div>
      {images[0]}
      <div className="chapter">
        <h3>Overview</h3>
        <p>{project.overview}</p>
      </div>
      {images[1]}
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
      <div className="chapter">
        <h3>Project links</h3>
        <div className="actions">
          <a
            className="pill"
            href={"https://github.com/" + project.repo}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub Repository
          </a>
          {project.live && (
            <a
              className="pill"
              href={project.live}
              target="_blank"
              rel="noopener noreferrer"
            >
              Live Demo
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
