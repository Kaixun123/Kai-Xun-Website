"use client"

import Image from "next/image"
import { Pause, Play } from "lucide-react"
import { useEffect, useRef, useState } from "react"

type AnimatedAvatarProps = {
  src: string
  poster: string
  alt: string
  width: number
  height: number
  sizes: string
  className?: string
  priority?: boolean
  scrollTargetId?: string
}

export function AnimatedAvatar({ src, poster, alt, width, height, sizes, className = "", priority = false, scrollTargetId }: AnimatedAvatarProps) {
  const container = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [motionAllowed, setMotionAllowed] = useState(false)
  const [inView, setInView] = useState(false)
  const [pageVisible, setPageVisible] = useState(true)
  const [paused, setPaused] = useState(false)
  const [readySource, setReadySource] = useState<string | null>(null)
  const [failedSource, setFailedSource] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const ready = readySource === src
  const failed = failedSource === src

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setMotionAllowed(!preference.matches)
    const visibility = () => setPageVisible(!document.hidden)
    update()
    visibility()
    preference.addEventListener("change", update)
    document.addEventListener("visibilitychange", visibility)
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 })
    if (container.current) observer.observe(container.current)
    return () => {
      preference.removeEventListener("change", update)
      document.removeEventListener("visibilitychange", visibility)
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    const player = video.current
    if (!player) return
    if (motionAllowed && inView && pageVisible && !paused && !failed) {
      // Autoplay may be blocked by the browser; leave a usable play control.
      void player.play().catch(() => setPlaying(false))
    } else {
      player.pause()
    }
    return () => player.pause()
  }, [src, motionAllowed, inView, pageVisible, paused, failed])

  useEffect(() => {
    const element = container.current
    if (!element || !motionAllowed || paused || !inView || !pageVisible) {
      element?.style.removeProperty("--avatar-y")
      element?.style.removeProperty("--avatar-turn")
      element?.style.removeProperty("--avatar-scale")
      return
    }

    let frame = 0
    const update = () => {
      frame = 0
      // Use the section as the reference so a sticky scene still reacts to scroll.
      const section = (scrollTargetId ? document.getElementById(scrollTargetId) : null) ?? element.closest("section") ?? element
      const rect = section.getBoundingClientRect()
      const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)))
      element.style.setProperty("--avatar-y", `${(0.5 - progress) * 38}px`)
      element.style.setProperty("--avatar-turn", `${(progress - 0.5) * 5}deg`)
      element.style.setProperty("--avatar-scale", `${1 + Math.sin(progress * Math.PI) * 0.055}`)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      cancelAnimationFrame(frame)
    }
  }, [scrollTargetId, motionAllowed, paused, inView, pageVisible])

  return (
    <div ref={container} className={`animated-avatar ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
      <div className="avatar-motion-layer">
      <Image className="avatar-poster" src={poster} alt={alt} width={width} height={height} sizes={sizes} priority={priority} />
      {motionAllowed && !failed && (
        <>
          <video
            key={src}
            ref={video}
            className={ready ? "avatar-video is-ready" : "avatar-video"}
            src={src}
            poster={poster}
            width={width}
            height={height}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            onLoadedData={() => setReadySource(src)}
            onError={() => setFailedSource(src)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
        </>
      )}
      </div>
      {motionAllowed && !failed && (
          <button
            type="button"
            className="avatar-motion-toggle"
            aria-label={playing ? `Pause animation: ${alt}` : `Play animation: ${alt}`}
            onClick={() => {
              if (playing) {
                setPaused(true)
              } else {
                setPaused(false)
                void video.current?.play().catch(() => setPlaying(false))
              }
            }}
          >
            {playing ? <Pause size={12} /> : <Play size={12} />}
            <span>{playing ? "Pause" : "Play"}</span>
          </button>
      )}
    </div>
  )
}
