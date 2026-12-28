"use client"

import Image from "next/image"
import { useRef, useState, type KeyboardEvent } from "react"
import { ArrowUpRight, Github, Plus } from "lucide-react"
import { projects } from "@/lib/portfolio"

const featured = [
  { project: projects[6], category: "AI / Reading & discovery", challenge: "Turn a busy week of AI news into useful techniques worth trying.", contribution: "Built a feed-to-reading pipeline with ranked entries, articles, diagrams, and past issues. Public reading, with protected publishing controls." },
  { project: projects[4], category: "Infrastructure / Tooling", challenge: "Make cloud infrastructure easier to scaffold.", contribution: "Visual template selection that generates Terraform files for AWS and Azure." },
  { project: projects[5], category: "Cloud / Sustainability", challenge: "Manage donated uniforms and plan their next useful life.", contribution: "Multi-role access, bulk donations, analytics, sustainability reports, and a repurposing planner." },
]
const otherProjects = [projects[2], projects[0], projects[1], projects[3]]
type Project = (typeof projects)[number]

function ProjectLinks({ project }: { project: Project }) {
  return <div className="project-links">
    {project.liveUrl !== "#" && <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">Live project <ArrowUpRight size={15} /></a>}
    {project.githubUrl !== "#" && <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">Source code <Github size={15} /></a>}
    {project.liveUrl === "#" && project.githubUrl === "#" && <span className="private-label">Private project</span>}
  </div>
}

export function ProjectsSection() {
  const [selected, setSelected] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const { project, category, challenge, contribution } = featured[selected]

  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    if (event.key === "ArrowRight") next = (index + 1) % featured.length
    else if (event.key === "ArrowLeft") next = (index + featured.length - 1) % featured.length
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = featured.length - 1
    else return
    event.preventDefault()
    setSelected(next)
    buttons.current[next]?.focus()
  }

  return (
    <section id="projects" className="section container" aria-labelledby="work-title">
      <div className="section-heading">
        <div><p className="eyebrow">01 / Things I have built</p><h2 id="work-title">Ideas into<br /><span className="serif-word">real things.</span></h2></div>
        <p>Cloud tools, useful applications,<br />and a few experiments along the way.</p>
      </div>
      <div className="project-tabs" role="tablist" aria-label="Featured projects">
        {featured.map(({ project: item }, index) => (
          <button key={item.num} ref={element => { buttons.current[index] = element }} type="button" role="tab" id={`project-tab-${index}`} aria-selected={selected === index} aria-controls="featured-project" tabIndex={selected === index ? 0 : -1} onClick={() => setSelected(index)} onKeyDown={event => handleKey(event, index)}>
            <span className="tab-number">0{index + 1}</span><span className="tab-title">{item.title === "Kunyah Ordering System" ? "Kunyah" : item.title}</span><ArrowUpRight size={16} />
          </button>
        ))}
      </div>
      <article id="featured-project" className="featured-project" role="tabpanel" aria-labelledby={`project-tab-${selected}`} tabIndex={0}>
        <a className="featured-image" href={project.image} target="_blank" rel="noopener noreferrer" aria-label={`View full ${project.title} screenshot`}>
          <div className="window-bar" aria-hidden="true"><span /><span /><span /><small>{project.title}</small></div>
          <Image key={project.image} src={project.image} alt={`${project.title} application screenshot`} width={1200} height={780} sizes="(max-width: 760px) 100vw, 55vw" />
          <span className="image-open"><ArrowUpRight size={18} /></span>
        </a>
        <div className="project-story" key={project.num}>
          <p className="eyebrow">{category}</p><h3>{project.title}</h3><p className="project-description">{project.description}</p>
          <dl><div><dt>The challenge</dt><dd>{challenge}</dd></div><div><dt>The build</dt><dd>{contribution}</dd></div></dl>
          <div className="tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
          <ProjectLinks project={project} />
        </div>
      </article>
      <div className="more-projects">
        <div className="more-heading"><h3>More from the workshop.</h3><span>{String(otherProjects.length).padStart(2, "0")} more builds</span></div>
        {otherProjects.map(item => (
          <details className="archive-project" key={item.num}>
            <summary><span>{item.title}</span><span className="archive-tags">{item.tags.slice(0, 2).join(" / ")}</span><Plus size={18} /></summary>
            <div className="archive-content"><a href={item.image} target="_blank" rel="noopener noreferrer" aria-label={`View full ${item.title} screenshot`}><Image src={item.image} alt={`${item.title} screenshot`} width={700} height={430} sizes="(max-width: 760px) 100vw, 35vw" /></a><div><p>{item.description}</p><div className="tags">{item.tags.map(tag => <span key={tag}>{tag}</span>)}</div><ProjectLinks project={item} /></div></div>
          </details>
        ))}
      </div>
    </section>
  )
}
