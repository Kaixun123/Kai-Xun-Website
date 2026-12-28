"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUpRight, Minimize2, UserRound } from "lucide-react"
import { AnimatedAvatar } from "@/components/animated-avatar"

const scenes = [
  { id: "home", activity: "wave", label: "Nice to meet you.", detail: "A builder, at heart.", alt: "Kai Xun avatar waving hello" },
  { id: "projects", activity: "working", label: "At the keyboard.", detail: "Turning ideas into useful things.", alt: "Kai Xun avatar working at a laptop" },
  { id: "about", activity: "fitness", label: "Off the keyboard.", detail: "A different kind of building.", alt: "Kai Xun avatar lifting a dumbbell" },
  { id: "achievements", activity: "celebrate", label: "Small wins. Keep going.", detail: "Always learning, always building.", alt: "Kai Xun avatar celebrating with both arms raised" },
  { id: "contact", activity: "wave", label: "See you around.", detail: "Good things start with a hello.", alt: "Kai Xun avatar waving goodbye" },
] as const

export function AvatarCompanion() {
  const [active, setActive] = useState(0)
  const [collapsed, setCollapsed] = useState(false)
  const expand = useRef<HTMLButtonElement>(null)
  const collapse = useRef<HTMLButtonElement>(null)
  const scene = scenes[active]

  useEffect(() => {
    const update = () => {
      const readingLine = window.innerHeight * 0.38
      let next = 0
      scenes.forEach((item, index) => {
        const section = document.getElementById(item.id)
        if (section && section.getBoundingClientRect().top <= readingLine) next = index
      })
      // The last section can be shorter than the screen; still greet the reader.
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8) next = scenes.length - 1
      setActive(next)
    }
    update()
    const layoutObserver = new ResizeObserver(update)
    const content = document.querySelector(".portfolio-content")
    if (content) layoutObserver.observe(content)
    scenes.forEach(({ id }) => {
      const section = document.getElementById(id)
      if (section) layoutObserver.observe(section)
    })
    // Only five section bounds are read. Update the activity directly so anchor
    // jumps and background-tab restores do not wait on a rendering frame.
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    document.addEventListener("visibilitychange", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      document.removeEventListener("visibilitychange", update)
      layoutObserver.disconnect()
    }
  }, [])

  return (
    <aside className={`avatar-companion${collapsed ? " is-collapsed" : ""}`} aria-label="Avatar companion" data-active-section={scene.id}>
      <button ref={expand} type="button" className="companion-expand" hidden={!collapsed} onClick={() => {
        setCollapsed(false)
        requestAnimationFrame(() => collapse.current?.focus())
      }}><UserRound size={16} /> Show avatar</button>
      <div className="companion-body" hidden={collapsed}>
        <div className="companion-topline"><span className="eyebrow">Kai Xun / Along for the scroll</span><button ref={collapse} className="companion-collapse" type="button" aria-label="Minimize avatar companion" onClick={() => {
          setCollapsed(true)
          requestAnimationFrame(() => expand.current?.focus())
        }}><Minimize2 size={15} /></button></div>
        <div className="companion-scene">
          {!collapsed && <AnimatedAvatar src={`/avatar/${scene.activity}-integrated.mp4`} poster={`/avatar/${scene.activity}-integrated.webp`} alt={scene.alt} width={480} height={480} priority sizes="(max-width: 1099px) 170px, 36vw" scrollTargetId={scene.id} />}
        </div>
        <div className="companion-caption" aria-live="polite" aria-atomic="true"><p className="handwritten">{scene.label}</p><p>{scene.detail}</p></div>
        <a className="companion-hello" href="#contact">Say hello <ArrowUpRight size={13} /></a>
      </div>
    </aside>
  )
}
