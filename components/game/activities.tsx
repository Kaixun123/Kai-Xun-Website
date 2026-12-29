"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowLeft, ArrowRight, Check, Dumbbell, RotateCcw, X } from "lucide-react"
import { PLANS, WORK_STEPS, type Plan } from "@/lib/game/model"

export function GameDialog({ children, title, onClose, wide = false }: { children: ReactNode; title: string; onClose: () => void; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    const previous = document.activeElement as HTMLElement | null
    if (element && !element.open) element.showModal()
    return () => { element?.close(); previous?.focus() }
  }, [])
  return <dialog ref={dialog} className={`game-dialog${wide ? " game-dialog-wide" : ""}`} aria-label={title} onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === dialog.current) onClose() }}>
    <div className="game-dialog-inner"><button type="button" className="game-icon-button game-dialog-close" onClick={onClose} aria-label="Close activity"><X size={18} /></button>{children}</div>
  </dialog>
}

export function WorkActivity({ onComplete }: { onComplete: () => void }) {
  const [sequence, setSequence] = useState<string[]>([])
  const [feedback, setFeedback] = useState("")
  const choices = [WORK_STEPS[3], WORK_STEPS[1], WORK_STEPS[0], WORK_STEPS[2]]
  const correct = sequence.length === 4 && sequence.every((step, i) => step === WORK_STEPS[i])
  return <>
    <p className="game-kicker">The workshop / 2 moments / 2 energy</p><h2>A small feature.<br /><em>A good process.</em></h2>
    <p className="game-modal-copy">Your reading page needs a new filter. Put these four steps in a sensible order, then ship it.</p>
    <ol className="work-sequence" aria-label="Your feature pipeline">{WORK_STEPS.map((_, i) => <li key={i}><span>{i + 1}</span>{sequence[i] ?? "Choose a step below"}{sequence[i] && <Check size={15} />}</li>)}</ol>
    <div className="work-choices">{choices.map(step => <button type="button" key={step} disabled={sequence.includes(step)} onClick={() => { setSequence(current => [...current, step]); setFeedback("") }}>{step}<ArrowRight size={14} /></button>)}</div>
    <p className="game-feedback" role="status">{feedback || (correct ? "Request understood. Feature built. Tests green. Ready to ship." : "Hint: understand the problem before building, and test before shipping.")}</p>
    <div className="game-dialog-actions"><button className="game-button game-button-quiet" onClick={() => { setSequence([]); setFeedback("") }}><RotateCcw size={15} /> Start over</button><button className="game-button" disabled={sequence.length !== 4} onClick={() => { if (correct) onComplete(); else setFeedback("Almost. Read the request first, build next, and run tests before you ship.") }}>Ship the feature <ArrowRight size={15} /></button></div>
  </>
}

export function GymActivity({ onComplete }: { onComplete: () => void }) {
  const [reps, setReps] = useState(0), [message, setMessage] = useState("Catch the marker inside the green zone."), [assisted, setAssisted] = useState(false)
  const marker = useRef<HTMLDivElement>(null), progress = useRef(.5), hitRef = useRef<() => void>(() => {}), lastHit = useRef(0)
  useEffect(() => { setAssisted(window.matchMedia("(prefers-reduced-motion: reduce)").matches) }, [])
  useEffect(() => {
    if (assisted || reps === 3) return
    let frame = 0
    const start = performance.now()
    const animate = (now: number) => {
      progress.current = (Math.sin((now - start) / 700) + 1) / 2
      if (marker.current) marker.current.style.left = `${progress.current * 100}%`
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [assisted, reps])
  const hit = () => {
    if (reps === 3 || performance.now() - lastHit.current < 260) return
    lastHit.current = performance.now()
    if (assisted || (progress.current >= .38 && progress.current <= .65)) {
      setReps(count => Math.min(3, count + 1)); setMessage(reps === 2 ? "Three clean reps. That counts as showing up." : "Good rep! Breathe, then go again.")
    } else setMessage("A little early or late. Take a breath and try again. No penalty.")
  }
  hitRef.current = hit
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.code === "Space" && !(event.target instanceof HTMLInputElement)) { event.preventDefault(); if (!event.repeat) hitRef.current() } }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])
  return <>
    <p className="game-kicker">The little gym / 2 moments / 3 energy</p><h2>Just a few<br /><em>good reps.</em></h2><p className="game-modal-copy">Press Lift or Space when the marker is in the green zone. Make three clean lifts. There is no penalty for trying again.</p>
    <div className="gym-reps" aria-label={`${reps} of 3 reps completed`}>{[0, 1, 2].map(index => <span key={index} className={reps > index ? "is-done" : ""}>{reps > index ? <Check size={26} /> : <Dumbbell size={26} />}</span>)}</div>
    {!assisted && <div className="gym-meter" aria-hidden="true"><span className="gym-target" /><div ref={marker} className="gym-marker" /></div>}
    <p className="game-feedback" role="status">{message}</p>
    <label className="game-assist"><input type="checkbox" checked={assisted} onChange={event => { setAssisted(event.target.checked); setMessage("Move at your own pace. Every press is a rep.") }} /> Relaxed reps / no timing required</label>
    <div className="game-dialog-actions"><span className="game-small-note">{reps} / 3 clean reps</span>{reps === 3 ? <button className="game-button" onClick={onComplete}>Finish workout <Check size={16} /></button> : <button className="game-button game-lift-button" onClick={hit}>Lift <Dumbbell size={18} /></button>}</div>
  </>
}

export function FriendsIntro({ onStart }: { onStart: () => void }) {
  return <><p className="game-kicker">Good company / restores 3 energy</p><h2>Find your people.<br /><em>Make a little time.</em></h2><p className="game-modal-copy">Alex, Sam, and Jo are around the neighborhood. Walk up to each of them and invite them with E or the interact button. Then meet back at the yellow umbrella.</p><div className="friend-intro-names"><span>Alex</span><span>Sam</span><span>Jo</span></div><p className="game-small-note">The task list can guide you to each friend. All three are fictional characters in this little world.</p><div className="game-dialog-actions"><button className="game-button" onClick={onStart}>Let&apos;s find them <ArrowRight size={15} /></button></div></>
}

export function FriendsActivity({ onComplete }: { onComplete: (plan: Plan) => void }) {
  const [plan, setPlan] = useState<Plan | null>(null)
  return <><p className="game-kicker">Good company / 2 moments / +3 energy</p><h2>Everyone&apos;s here.<br /><em>What&apos;s the plan?</em></h2><p className="game-modal-copy">The best plan is the one you actually make time for. Pick something for the four of you.</p><div className="friend-plan-options">{PLANS.map((option, index) => <button type="button" key={option} aria-pressed={plan === option} onClick={() => setPlan(option)}><span>{["A good meal and a catch-up", "Fresh air, no agenda", "One more round, probably"][index]}</span><strong>{option}</strong>{plan === option && <Check size={18} />}</button>)}</div><div className="game-dialog-actions"><span className="game-small-note">A little connection goes a long way.</span><button className="game-button" disabled={!plan} onClick={() => { if (plan) onComplete(plan) }}>Make time <ArrowRight size={15} /></button></div></>
}

export function HelpContent({ onClose }: { onClose: () => void }) {
  return <><p className="game-kicker">A tiny field guide</p><h2>Your afternoon.<br /><em>Your order.</em></h2><div className="game-help-rows"><p><strong>Get around</strong>WASD or arrow keys. Click or tap the ground to walk there. The task buttons also guide you to a destination.</p><p><strong>Join in</strong>Approach a glowing circle or a friend. Press E or use the interact button.</p><p><strong>Take care</strong>You start with 4 energy. Work uses 2, gym uses 3, and friends restore 3. Take a social break before you run out.</p><p><strong>Take your time</strong>There is no ticking deadline. Six moments, three stops. Your completed activities save in this browser.</p></div><div className="game-dialog-actions"><button className="game-button" onClick={onClose}><ArrowLeft size={15} /> Back to the neighborhood</button></div></>
}
