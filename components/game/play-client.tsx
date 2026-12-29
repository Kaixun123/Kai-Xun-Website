"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Check, Code2, Dumbbell, HelpCircle, MapPin, Pause, Play, RotateCcw, Users, Zap } from "lucide-react"
import { FRIENDS, INITIAL_ENERGY, MAX_ENERGY, SAVE_KEY, START, TASKS, canDo, energyFor, finishTask, freshDay, inviteFriend, momentsLeft, nearbyInteraction, parseSave, type DayState, type Nearby, type Plan, type Point, type TaskId } from "@/lib/game/model"
import { FriendsActivity, FriendsIntro, GameDialog, GymActivity, HelpContent, WorkActivity } from "./activities"
import type { Movement, Player } from "./neighborhood"

const Neighborhood = dynamic(() => import("./neighborhood"), { ssr: false, loading: () => <div className="game-loading-scene">Planting trees. Opening the workshop...</div> })
type Modal = "work" | "gym" | "friends-intro" | "friends" | "help" | null
const TASK_ICONS = { work: Code2, gym: Dumbbell, friends: Users }

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function PlayClient() {
  const [day, setDay] = useState<DayState>(freshDay)
  const [phase, setPhase] = useState<"intro" | "playing" | "results">("intro")
  const [modal, setModal] = useState<Modal>(null), [paused, setPaused] = useState(false)
  const [nearby, setNearby] = useState<Nearby | null>(null), [note, setNote] = useState("")
  const [ready, setReady] = useState(false), [unavailable, setUnavailable] = useState(false)
  const [loadedSave, setLoadedSave] = useState(false), [canSave, setCanSave] = useState(true)
  const [destination, setDestination] = useState<{ point: Point; serial: number } | null>(null)
  const player = useRef<Player>({ ...START, angle: 0, moving: false }), input = useRef<Movement>({ x: 0, z: 0 }), serial = useRef(0)
  const interactRef = useRef<() => void>(() => {})
  const running = phase === "playing" && !paused && !modal
  const energy = energyFor(day.completed)

  useEffect(() => {
    try {
      const saved = parseSave(localStorage.getItem(SAVE_KEY))
      if (saved) { setDay(saved); if (saved.completed.length === 3) setPhase("results") }
    } catch { setCanSave(false) }
    setLoadedSave(true)
  }, [])
  useEffect(() => {
    if (!loadedSave) return
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(day)) } catch { setCanSave(false) }
  }, [day, loadedSave])
  useEffect(() => {
    if (!note) return
    const timer = window.setTimeout(() => setNote(""), 6000)
    return () => window.clearTimeout(timer)
  }, [note])

  const onReady = useCallback(() => setReady(true), [])
  const onUnavailable = useCallback(() => { setUnavailable(true); setReady(true) }, [])
  const onNearby = useCallback((value: Nearby | null) => setNearby(value), [])
  const walkTo = useCallback((point: Point) => { setDestination({ point, serial: ++serial.current }) }, [])

  const openTask = (id: TaskId) => {
    if (day.completed.includes(id)) { setNote("That part of your day is already done. There is still a little world to explore."); return }
    if (!canDo(day, id)) { setNote("A little low on energy. Make time for friends, then come back refreshed."); return }
    if (id === "friends") {
      if (!day.socialStarted) setModal("friends-intro")
      else if (day.invited.length === 3) setModal("friends")
      else { const friend = FRIENDS.find(f => !day.invited.includes(f.id))!; setNote(`Find ${friend.name} and invite them. The task list can guide you there.`); if (!unavailable) walkTo(friend.point) }
    } else setModal(id)
  }
  const interact = () => {
    if (!running) return
    const current = nearbyInteraction(player.current, day)
    if (!current) return
    if (current.kind === "friend") {
      const friend = FRIENDS.find(f => f.id === current.id)!
      setDay(currentDay => inviteFriend(currentDay, friend.id))
      setNote(`${friend.name}: "Count me in. See you by the yellow umbrella!"`)
    } else openTask(current.id as TaskId)
  }
  interactRef.current = interact

  useEffect(() => {
    const keys = new Set<string>()
    const update = () => { input.current = { x: Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")), z: Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup")) } }
    const clear = () => { keys.clear(); input.current = { x: 0, z: 0 } }
    const down = (event: KeyboardEvent) => {
      if (!running || event.metaKey || event.ctrlKey || event.altKey) return
      const key = event.key.toLowerCase()
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) { event.preventDefault(); keys.add(key); update() }
      if (key === "e" && !event.repeat) { event.preventDefault(); interactRef.current() }
      if (key === "escape") { event.preventDefault(); clear(); setPaused(true) }
    }
    const up = (event: KeyboardEvent) => { keys.delete(event.key.toLowerCase()); update() }
    const visibility = () => { if (document.hidden) { clear(); if (running) setPaused(true) } }
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", clear); document.addEventListener("visibilitychange", visibility)
    return () => { clear(); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", clear); document.removeEventListener("visibilitychange", visibility) }
  }, [running])

  const complete = (id: TaskId, plan?: Plan) => {
    const next = finishTask(day, id, plan)
    if (next === day) return
    setDay(next); setModal(null)
    setNote(id === "work" ? "Feature shipped. A small improvement, out in the world." : id === "gym" ? "Workout done. Showing up is a win." : "Good company, good energy. That was time well spent.")
    if (next.completed.length === 3) setPhase("results")
  }
  const restart = () => {
    setDay(freshDay()); setModal(null); setPaused(false); setPhase("playing"); setNote("A fresh afternoon. Pick your first stop.")
    player.current = { ...START, angle: 0, moving: false }; input.current = { x: 0, z: 0 }; walkTo(START)
  }
  const guideTo = (id: TaskId) => {
    if (unavailable) { openTask(id); return }
    const task = TASKS.find(t => t.id === id)!
    const missing = id === "friends" && day.socialStarted ? FRIENDS.find(f => !day.invited.includes(f.id)) : null
    walkTo(missing?.point ?? task.point)
    setNote(missing ? `Walking to ${missing.name}. Say hello when you arrive.` : `Walking to ${task.location.toLowerCase()}. Press E or Interact when you arrive.`)
  }
  const inviteFromList = (id: string) => {
    const friend = FRIENDS.find(f => f.id === id)!
    if (unavailable) { setDay(current => inviteFriend(current, id)); setNote(`${friend.name} is coming along.`) }
    else walkTo(friend.point)
  }

  return (
    <main className="play-page">
      <div className="game-viewport" aria-label="A miniature neighborhood with a workshop, gym, and meeting spot">
        <SceneBoundary onError={onUnavailable}><Neighborhood day={day} active={running} player={player} input={input} destination={destination} onWalk={walkTo} onNearby={onNearby} onReady={onReady} onUnavailable={onUnavailable} /></SceneBoundary>
        {unavailable && <div className="game-no-canvas"><MapPin size={38} /><h2>A little day, wherever you are.</h2><p>The 3D view is unavailable in this browser. Use the activity buttons to play the same three challenges.</p></div>}
      </div>

      <header className="game-header">
        <Link href="/" className="game-back" aria-label="Back to portfolio"><ArrowLeft size={18} /><span>Portfolio</span></Link>
        <div className="game-wordmark"><span>A DAY WITH</span><h1>Kai Xun<span>.</span></h1></div>
        <div className="game-header-actions"><button className="game-icon-button" aria-label="How to play" onClick={() => setModal("help")}><HelpCircle size={19} /></button><button className="game-icon-button" aria-label="Pause game" disabled={phase !== "playing"} onClick={() => setPaused(true)}><Pause size={18} /></button></div>
      </header>

      <aside className="game-task-panel" aria-label="Your afternoon">
        <div className="game-day-status"><div><span className="game-kicker">A little work. A little life.</span><strong>{momentsLeft(day)} <small>moments left</small></strong></div><div className="game-energy" aria-label={`${energy} of ${MAX_ENERGY} energy`}><Zap size={14} /><span>{Array.from({ length: MAX_ENERGY }, (_, index) => <i key={index} className={index < energy ? "filled" : ""} />)}</span></div></div>
        <div className="game-task-list">{TASKS.map(task => { const done = day.completed.includes(task.id), Icon = TASK_ICONS[task.id]; return <div className={`game-task ${done ? "is-complete" : ""}`} key={task.id}>
          <button type="button" disabled={done || phase !== "playing" || !!modal || paused} onClick={() => guideTo(task.id)} aria-label={`${unavailable ? "Open" : "Walk to"} ${task.location.toLowerCase()}`}><span className="game-task-icon">{done ? <Check size={18} /> : <Icon size={18} />}</span><span><strong>{task.name}</strong><small>{done ? "A good part of the day." : task.id === "friends" && day.socialStarted ? `${day.invited.length}/3 friends invited` : `${task.location} / ${task.cost ? `-${task.cost}` : "+3"} energy`}</small></span>{!done && <ArrowRight size={15} />}</button>
          {task.id === "friends" && day.socialStarted && !done && <div className="game-friend-list">{FRIENDS.map(friend => <button key={friend.id} disabled={day.invited.includes(friend.id) || !running} onClick={() => inviteFromList(friend.id)}>{day.invited.includes(friend.id) ? <Check size={11} /> : <MapPin size={11} />}{friend.name}</button>)}</div>}
          {done && task.id === "work" && <a className="game-project-reward" href="https://ai-digest-lemon.vercel.app/" target="_blank" rel="noopener noreferrer">See the real Briefing project <ArrowUpRight size={12} /></a>}
        </div> })}</div>
        <p className="game-save-note">{canSave ? "Your stops save in this browser." : "Progress lasts for this visit."}</p>
      </aside>

      <div className="game-bottom-bar">
        <p><span>WASD / arrows</span> to wander <span>E</span> to interact<br /><small>Or click / tap the ground. The task list can guide you, too.</small></p>
        <button className="game-interact" data-nearby-id={nearby?.id ?? ""} disabled={!nearby || !running || (!!nearby && nearby.kind === "task" && day.completed.includes(nearby.id as TaskId))} onClick={interact}><span>E</span>{nearby?.label ?? "Wander a little closer"}<ArrowRight size={16} /></button>
      </div>
      <div className="game-touch-pad" aria-label="Movement controls">{[{ x: 0, z: -1, label: "Move up", Icon: ArrowUp }, { x: -1, z: 0, label: "Move left", Icon: ArrowLeft }, { x: 0, z: 1, label: "Move down", Icon: ArrowDown }, { x: 1, z: 0, label: "Move right", Icon: ArrowRight }].map(({ x, z, label, Icon }) => <button key={label} aria-label={label} disabled={!running} onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); input.current = { x, z } }} onPointerUp={() => { input.current = { x: 0, z: 0 } }} onPointerCancel={() => { input.current = { x: 0, z: 0 } }} onLostPointerCapture={() => { input.current = { x: 0, z: 0 } }}><Icon size={20} /></button>)}</div>
      <div className="game-toast" role="status" aria-live="polite">{note}</div>

      {phase === "intro" && !modal && <GameDialog title="Welcome to a day with Kai Xun" onClose={() => { if (ready) setPhase("playing") }} wide>
        <p className="game-kicker">A tiny playable afternoon / first edition</p><h2>A little work.<br />A little life.<br /><em>A day with Kai Xun.</em></h2><p className="game-modal-copy">Welcome to my little corner of the world. Ship a feature, get a workout in, and make time for friends. Three stops. Your order. No ticking clock.</p><div className="game-intro-stops"><span><Code2 size={18} /> Build something</span><span><Dumbbell size={18} /> Show up</span><span><Users size={18} /> Find your people</span></div><p className="game-small-note">Move with WASD or arrows, or click / tap to walk. Press E near a destination. Your energy starts at {INITIAL_ENERGY}; friends help you recharge.</p><div className="game-dialog-actions"><button className="game-button" disabled={!ready} onClick={() => setPhase("playing")}>{ready ? day.completed.length || day.invited.length ? "Continue your afternoon" : "Step outside" : "Opening the neighborhood..."}<ArrowRight size={16} /></button>{(day.completed.length > 0 || day.invited.length > 0) && <button className="game-button game-button-quiet" onClick={restart}>Start fresh</button>}</div>
      </GameDialog>}

      {phase === "results" && <GameDialog title="Your afternoon, well spent" onClose={() => setPhase("playing")} wide><p className="game-kicker">Three little things. A good day.</p><h2>You made<br /><em>time for it all.</em></h2><p className="game-modal-copy">A feature out in the world, a workout done, and {day.plan?.toLowerCase() ?? "time"} with friends. That feels like an afternoon well spent.</p><div className="game-results"><p><Code2 size={20} /><span><strong>Something shipped.</strong>A small feature, built and tested.</span><Check size={18} /></p><p><Dumbbell size={20} /><span><strong>You showed up.</strong>Three clean reps at the little gym.</span><Check size={18} /></p><p><Users size={20} /><span><strong>Good company.</strong>{day.plan} with Alex, Sam, and Jo.</span><Check size={18} /></p></div><div className="game-dialog-actions"><button className="game-button" onClick={restart}>Another afternoon <RotateCcw size={15} /></button><Link className="game-button game-button-quiet" href="/">Explore my portfolio <ArrowUpRight size={15} /></Link></div><a className="game-results-link" href="https://ai-digest-lemon.vercel.app/" target="_blank" rel="noopener noreferrer">Read Briefing, the real project behind the feature <ArrowUpRight size={13} /></a></GameDialog>}

      {paused && phase === "playing" && !modal && <GameDialog title="Game paused" onClose={() => setPaused(false)}><p className="game-kicker">Take a breather</p><h2>The day<br /><em>can wait.</em></h2><p className="game-modal-copy">No rush. Your completed stops are saved on this device.</p><div className="game-pause-actions"><button className="game-button" onClick={() => setPaused(false)}>Keep wandering <Play size={15} /></button><button className="game-button game-button-quiet" onClick={restart}>Start a fresh day <RotateCcw size={15} /></button><Link className="game-text-link" href="/">Back to the portfolio <ArrowUpRight size={14} /></Link></div></GameDialog>}
      {modal && <GameDialog title={modal === "help" ? "How to play" : "Afternoon activity"} onClose={() => setModal(null)}>{modal === "work" ? <WorkActivity onComplete={() => complete("work")} /> : modal === "gym" ? <GymActivity onComplete={() => complete("gym")} /> : modal === "friends-intro" ? <FriendsIntro onStart={() => { setDay(current => ({ ...current, socialStarted: true })); setModal(null); setNote("Find Alex, Sam, and Jo. The task list has a guide button for each friend.") }} /> : modal === "friends" ? <FriendsActivity onComplete={plan => complete("friends", plan)} /> : <HelpContent onClose={() => setModal(null)} />}</GameDialog>}
    </main>
  )
}
