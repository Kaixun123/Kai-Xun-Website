import { ArrowDown, ArrowUpRight, Gamepad2 } from "lucide-react"
import Link from "next/link"

export function HeroSection() {
  return (
    <section id="home" className="hero container" aria-labelledby="intro-title">
      <p className="eyebrow">Juay Kai Xun / Software Engineer</p>
      <h1 id="intro-title">Cloud thinker.<br /><span>Hands-on builder.</span></h1>
      <div className="intro-copy">
        <p className="current-role">Junior Software Engineer at <a href="https://watchtowr.com/" target="_blank" rel="noopener noreferrer">watchTowr <ArrowUpRight size={13} /></a></p>
        <p className="hero-description">I build software and turn complex ideas into useful things.</p>
        <p className="hero-detail">Based in Singapore. Exploring cloud systems, automation, and AI through hands-on projects.</p>
        <div className="hero-actions"><a href="#projects" className="button button-primary">Explore my work <ArrowDown size={16} /></a><a href="#contact" className="text-link">Say hello <ArrowUpRight size={16} /></a></div>
        <Link className="play-day-link" href="/play" prefetch={false}><Gamepad2 size={19} /><span><strong>Play a day in my life</strong><small>A tiny neighborhood. Three little adventures.</small></span><ArrowUpRight size={17} /></Link>
        <a className="latest-build" href="https://ai-digest-lemon.vercel.app/" target="_blank" rel="noopener noreferrer"><span>Latest build</span> Briefing / my AI reading page <ArrowUpRight size={14} /></a>
        <p className="availability"><span className="status-dot" /> Singapore / Available to network</p>
      </div>
      <div className="hero-bottom" aria-label="Core capabilities"><span>AWS + Azure</span><span>Infrastructure as code</span><span>AI-powered solutions</span><span>DevOps & automation</span></div>
    </section>
  )
}
