export type TaskId = "work" | "gym" | "friends"
export type Point = { x: number; z: number }
export type Rect = { x: number; z: number; halfX: number; halfZ: number }
export type Plan = "Hawker dinner" | "Park walk" | "Board games"
export type DayState = {
  version: 1
  completed: TaskId[]
  invited: string[]
  socialStarted: boolean
  plan: Plan | null
}

export const SAVE_KEY = "kai-xun-play-day-v1"
export const START: Point = { x: 0, z: .4 }
export const MAX_ENERGY = 6
export const INITIAL_ENERGY = 4
export const WORLD = { minX: -10, maxX: 10, minZ: -7.5, maxZ: 7.5 }
export const TASKS = [
  { id: "work" as const, name: "Ship a feature", location: "The workshop", point: { x: -6, z: -1.4 }, cost: 2, reward: 0, hint: "Put a tiny feature through its paces." },
  { id: "gym" as const, name: "Get a few reps in", location: "The little gym", point: { x: 6, z: -1.4 }, cost: 3, reward: 0, hint: "Three good reps. A little stronger." },
  { id: "friends" as const, name: "Make time for friends", location: "The meeting spot", point: { x: 0, z: 3.1 }, cost: 0, reward: 3, hint: "Find your people. Pick a plan." },
] as const
export const FRIENDS = [
  { id: "alex", name: "Alex", point: { x: -5.7, z: 3.3 }, seat: { x: -1.9, z: 4.8 }, color: "#bd735d" },
  { id: "sam", name: "Sam", point: { x: 5.6, z: 3.6 }, seat: { x: 1.9, z: 4.8 }, color: "#7c8eae" },
  { id: "jo", name: "Jo", point: { x: 2.7, z: 6.4 }, seat: { x: -.65, z: 5.8 }, color: "#c09b53" },
] as const
export const TREES = [[-8.8, 1.6], [-8.8, 5.9], [-3.5, 6.6], [8.8, 1.5], [8.8, 6.2], [2.8, -6.7], [-1.8, -6.6]] as const
export const OBSTACLES: Rect[] = [
  { x: -6, z: -4.6, halfX: 2.6, halfZ: 2.1 },
  { x: 6, z: -4.6, halfX: 2.6, halfZ: 2.1 },
  { x: 0, z: 4.8, halfX: 1.05, halfZ: .6 },
  { x: 0, z: 6.15, halfX: 1.6, halfZ: .28 },
  { x: -2.05, z: 4.8, halfX: .25, halfZ: 1 },
  { x: 2.05, z: 4.8, halfX: .25, halfZ: 1 },
  ...TREES.map(([x, z]) => ({ x, z, halfX: .48, halfZ: .48 })),
]

export const WORK_STEPS = ["Understand the request", "Build the feature", "Run the tests", "Ship it"] as const
export const PLANS: Plan[] = ["Hawker dinner", "Park walk", "Board games"]
export function freshDay(): DayState { return { version: 1, completed: [], invited: [], socialStarted: false, plan: null } }
export function energyFor(completed: readonly TaskId[]): number {
  return completed.reduce((energy, id) => {
    const task = TASKS.find(t => t.id === id)!
    return Math.min(MAX_ENERGY, energy - task.cost + task.reward)
  }, INITIAL_ENERGY)
}
export function momentsLeft(day: DayState): number { return 6 - day.completed.length * 2 }
export function canDo(day: DayState, id: TaskId): boolean {
  const task = TASKS.find(t => t.id === id)!
  return !day.completed.includes(id) && momentsLeft(day) >= 2 && energyFor(day.completed) >= task.cost
}
export function finishTask(day: DayState, id: TaskId, plan?: Plan): DayState {
  if (!canDo(day, id)) return day
  if (id === "friends" && (day.invited.length !== FRIENDS.length || !plan || !PLANS.includes(plan))) return day
  return { ...day, completed: [...day.completed, id], plan: id === "friends" ? plan! : day.plan }
}
export function inviteFriend(day: DayState, id: string): DayState {
  if (!FRIENDS.some(f => f.id === id) || day.invited.includes(id) || day.completed.includes("friends")) return day
  return { ...day, socialStarted: true, invited: [...day.invited, id] }
}
export function parseSave(raw: string | null): DayState | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<DayState>
    if (value.version !== 1 || !Array.isArray(value.completed) || !Array.isArray(value.invited) || typeof value.socialStarted !== "boolean") return null
    if (new Set(value.completed).size !== value.completed.length || value.completed.length > 3) return null
    if (value.completed.some(id => !TASKS.some(t => t.id === id))) return null
    if (new Set(value.invited).size !== value.invited.length || value.invited.some(id => !FRIENDS.some(f => f.id === id))) return null
    if (value.plan !== null && !PLANS.includes(value.plan as Plan)) return null
    if (value.completed.includes("friends") && (value.invited.length !== 3 || !value.plan)) return null
    if (!value.completed.includes("friends") && value.plan !== null) return null
    for (let i = 1; i <= value.completed.length; i++) if (energyFor(value.completed.slice(0, i)) < 0) return null
    return { version: 1, completed: value.completed, invited: value.invited, socialStarted: value.socialStarted, plan: value.plan as Plan | null }
  } catch { return null }
}

export function distance(a: Point, b: Point): number { return Math.hypot(a.x - b.x, a.z - b.z) }
export function walkable(point: Point, radius = .28): boolean {
  if (point.x < WORLD.minX + radius || point.x > WORLD.maxX - radius || point.z < WORLD.minZ + radius || point.z > WORLD.maxZ - radius) return false
  return !OBSTACLES.some(b => Math.abs(point.x - b.x) < b.halfX + radius && Math.abs(point.z - b.z) < b.halfZ + radius)
}
export function moveWithCollision(from: Point, dx: number, dz: number): Point {
  let result = { ...from }
  if (walkable({ x: from.x + dx, z: from.z })) result.x += dx
  if (walkable({ x: result.x, z: from.z + dz })) result.z += dz
  return result
}

// A small navigation grid lets click/tap movement route around furniture and trees.
export function findPath(start: Point, target: Point): Point[] {
  const step = .5
  const key = (p: Point) => `${p.x},${p.z}`
  const snap = (p: Point): Point => ({ x: Math.round(p.x / step) * step, z: Math.round(p.z / step) * step })
  const nearest = (p: Point): Point | null => {
    let best: Point | null = null, bestDistance = Infinity
    for (let x = -9.5; x <= 9.5; x += step) for (let z = -7; z <= 7; z += step) {
      const candidate = { x, z }, d = distance(p, candidate)
      if (d < bestDistance && walkable(candidate)) { best = candidate; bestDistance = d }
    }
    return best
  }
  const origin = walkable(snap(start)) ? snap(start) : nearest(start)
  const goal = walkable(snap(target)) ? snap(target) : nearest(target)
  if (!origin || !goal) return []
  const open: Point[] = [origin], came = new Map<string, Point>(), scores = new Map<string, number>([[key(origin), 0]]), closed = new Set<string>()
  const offsets = [[step, 0], [-step, 0], [0, step], [0, -step], [step, step], [step, -step], [-step, step], [-step, -step]]
  while (open.length) {
    open.sort((a, b) => (scores.get(key(a))! + distance(a, goal)) - (scores.get(key(b))! + distance(b, goal)))
    const current = open.shift()!, currentKey = key(current)
    if (currentKey === key(goal)) {
      const path: Point[] = [current]
      let cursor = current
      while (came.has(key(cursor))) { cursor = came.get(key(cursor))!; path.unshift(cursor) }
      return path
    }
    if (closed.has(currentKey)) continue
    closed.add(currentKey)
    for (const [dx, dz] of offsets) {
      const next = { x: current.x + dx, z: current.z + dz }, nextKey = key(next)
      if (closed.has(nextKey) || !walkable(next)) continue
      if (dx && dz && (!walkable({ x: current.x + dx, z: current.z }) || !walkable({ x: current.x, z: current.z + dz }))) continue
      const score = scores.get(currentKey)! + Math.hypot(dx, dz)
      if (score >= (scores.get(nextKey) ?? Infinity)) continue
      scores.set(nextKey, score); came.set(nextKey, current)
      if (!open.some(p => key(p) === nextKey)) open.push(next)
    }
  }
  return []
}

export type Nearby = { kind: "task" | "friend"; id: string; label: string }
export function nearbyInteraction(position: Point, day: DayState): Nearby | null {
  const choices: { point: Point; interaction: Nearby }[] = TASKS.map(task => ({ point: task.point, interaction: { kind: "task", id: task.id, label: day.completed.includes(task.id) ? `${task.name} / done` : task.id === "friends" && day.socialStarted && day.invited.length < 3 ? `Friends invited: ${day.invited.length}/3` : task.name } }))
  for (const friend of FRIENDS) if (!day.invited.includes(friend.id) && !day.completed.includes("friends")) choices.push({ point: friend.point, interaction: { kind: "friend", id: friend.id, label: `Invite ${friend.name}` } })
  const closest = choices.sort((a, b) => distance(position, a.point) - distance(position, b.point))[0]
  return closest && distance(position, closest.point) < 1.55 ? closest.interaction : null
}
