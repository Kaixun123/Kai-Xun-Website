import { Award, BadgeCheck } from "lucide-react"

const achievements = [
  { year: "2025", title: "AWS SysOps Administrator Associate", description: "Monitoring, maintaining, and securing AWS workloads.", category: "Amazon Web Services", icon: BadgeCheck },
  { year: "2024", title: "AWS Solutions Architect Associate", description: "Designing secure, cost-efficient, scalable cloud solutions.", category: "Amazon Web Services", icon: BadgeCheck },
  { year: "2024", title: "UBS SMU-X IT Solution Architecture Award", description: "Top team recognition in SMU's CS301 IT Solution Architecture course, sponsored by UBS.", category: "Team award", icon: Award },
]

export function AchievementsSection() {
  return <section id="achievements" className="recognition-section" aria-labelledby="recognition-title"><div className="container"><div className="recognition-heading"><p className="eyebrow">03 / Milestones along the way</p><h2 id="recognition-title">Always learning.<span className="serif-word"> Building on it.</span></h2></div><div className="recognition-grid">{achievements.map(({ icon: Icon, ...item }) => <article key={item.title}><div className="recognition-meta"><Icon size={24} strokeWidth={1.4} /><span>{item.year}</span></div><h3>{item.title}</h3><p>{item.description}</p><span className="recognition-issuer">{item.category}</span></article>)}</div></div></section>
}
