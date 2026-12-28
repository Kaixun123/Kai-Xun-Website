import { ArrowUpRight, Github, Linkedin } from "lucide-react"

export function ContactSection() {
  return <section id="contact" className="contact-section container" aria-labelledby="contact-title">
    <div className="contact-intro"><p className="eyebrow">04 / Good things start with a hello</p><h2 id="contact-title">Let&apos;s build<br /><span className="serif-word">something useful.</span></h2><p>A cloud challenge, a project idea, or a conversation about tech.<br />I would love to hear from you.</p><a className="contact-email" href="mailto:juaykaixun@hotmail.com">juaykaixun@hotmail.com <ArrowUpRight size={24} /></a><div className="contact-links"><a href="https://www.linkedin.com/in/juay-kai-xun" target="_blank" rel="noopener noreferrer"><Linkedin size={16} /> LinkedIn <ArrowUpRight size={14} /></a><a href="https://github.com/Kaixun123" target="_blank" rel="noopener noreferrer"><Github size={16} /> GitHub <ArrowUpRight size={14} /></a><a href="tel:+6598468966">+65 9846 8966 <ArrowUpRight size={14} /></a></div></div>

  </section>
}
