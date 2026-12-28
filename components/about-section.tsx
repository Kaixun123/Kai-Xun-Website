import { ArrowUpRight, Cloud, Code2, Workflow } from "lucide-react"

const capabilities = [
  { icon: Cloud, title: "Cloud architecture", description: "Scalable, secure, cost-effective infrastructure. Built to support business growth.", technologies: "AWS / Azure" },
  { icon: Workflow, title: "Automation & DevOps", description: "Infrastructure as code and modern delivery practices, from setup to migration.", technologies: "Terraform / DevOps" },
  { icon: Code2, title: "Applications & AI", description: "Useful applications and AI-powered infrastructure, backed by a hands-on approach.", technologies: "Python / Node.js / Java / AI" },
]

export function AboutSection() {
  return (
    <section id="about" className="about-section" aria-labelledby="about-title">
      <div className="container">
        <div className="section-heading"><div><p className="eyebrow">02 / Behind the builds</p><h2 id="about-title">Curious by nature.<br /><span className="serif-word">Builder by habit.</span></h2></div><a className="text-link" href="https://github.com/Kaixun123" target="_blank" rel="noopener noreferrer">Follow the experiments <ArrowUpRight size={16} /></a></div>
        <div className="about-layout">
          <div className="about-copy"><h3>Hi, I am Kai Xun.</h3><p className="about-current-role">I am a Junior Software Engineer at <a href="https://watchtowr.com/" target="_blank" rel="noopener noreferrer">watchTowr</a>, based in Singapore.</p><p>With experience spanning cloud architecture and infrastructure design, I specialize in creating scalable, secure, and cost-effective solutions that drive business growth. My expertise covers AWS, Azure, and modern DevOps practices.</p><p>Outside work, I explore new tech, experiment with programming languages, and build personal projects. My latest is Briefing, a reading page that turns the week in AI into practical techniques, articles, and diagrams.</p><div className="capability-list">{capabilities.map(({ icon: Icon, title, description, technologies }) => <article className="capability" key={title}><Icon size={20} strokeWidth={1.5} /><div><h3>{title}</h3><p>{description}</p><span>{technologies}</span></div></article>)}</div></div>
        </div>
      </div>
    </section>
  )
}
