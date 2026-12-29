"use client"

import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react"
import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { FRIENDS, START, TASKS, TREES, findPath, moveWithCollision, nearbyInteraction, type DayState, type Nearby, type Point } from "@/lib/game/model"

export type Player = Point & { angle: number; moving: boolean }
export type Movement = { x: number; z: number }
export type WorldProps = {
  day: DayState
  active: boolean
  player: MutableRefObject<Player>
  input: MutableRefObject<Movement>
  destination: { point: Point; serial: number } | null
  onNearby: (nearby: Nearby | null) => void
  onReady: () => void
  onUnavailable: () => void
}

function Block({ at, size, color, rotation = 0 }: { at: [number, number, number]; size: [number, number, number]; color: string; rotation?: number }) {
  return <mesh position={at} rotation={[0, rotation, 0]} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.85} /></mesh>
}

function Sign({ text, position, accent = "#386857", small = false }: { text: string; position: [number, number, number]; accent?: string; small?: boolean }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 512; canvas.height = 112
    const context = canvas.getContext("2d")!
    context.fillStyle = "#fff9e9"; context.beginPath(); context.roundRect(3, 3, 506, 106, 22); context.fill()
    context.strokeStyle = accent; context.lineWidth = 3; context.stroke()
    context.font = "600 35px system-ui, sans-serif"; context.textAlign = "center"; context.textBaseline = "middle"; context.fillStyle = accent
    context.fillText(text, 256, 58, 470)
    const result = new THREE.CanvasTexture(canvas); result.colorSpace = THREE.SRGBColorSpace
    return result
  }, [text, accent])
  useEffect(() => () => texture.dispose(), [texture])
  return <sprite position={position} scale={small ? [1.8, .4, 1] : [3.8, .84, 1]}><spriteMaterial map={texture} transparent depthTest={false} /></sprite>
}

function Tree({ x, z, index }: { x: number; z: number; index: number }) {
  return <group position={[x, .05, z]}>
    <mesh position={[0, .7, 0]} castShadow><cylinderGeometry args={[.13, .19, 1.5, 7]} /><meshStandardMaterial color="#937755" /></mesh>
    {[[-.25, 1.8, 0], [.28, 2.15, .15], [0, 2.5, -.12]].map((p, i) => <mesh key={i} position={p as [number, number, number]} castShadow><icosahedronGeometry args={[.87 - i * .08, 1]} /><meshStandardMaterial color={index % 2 ? "#7f9d72" : "#588b70"} roughness={1} flatShading /></mesh>)}
  </group>
}

function Building({ gym = false }: { gym?: boolean }) {
  const x = gym ? 6 : -6
  const wall = gym ? "#94b9a6" : "#d89c88"
  return <group position={[x, 0, -4.6]}>
    <Block at={[0, .13, 0]} size={[5.2, .26, 4.2]} color={gym ? "#698f7b" : "#b37f69"} />
    <Block at={[0, 1.3, -1.95]} size={[5.2, 2.6, .2]} color={wall} />
    <Block at={[-2.5, .95, 0]} size={[.2, 1.9, 3.9]} color={wall} />
    <Block at={[2.5, .95, 0]} size={[.2, 1.9, 3.9]} color={wall} />
    <Block at={[0, 2.65, -.9]} size={[5.5, .18, 2.7]} color={gym ? "#3e705f" : "#bc7967"} />
    <Block at={[0, .08, 2.5]} size={[2.3, .16, .85]} color="#eee0c5" />
    <Block at={[0, 1.95, -1.8]} size={[2.8, .9, .04]} color={gym ? "#e3ecdf" : "#e4c4aa"} />
    {gym ? <>
      <Block at={[-.9, .34, .25]} size={[1.1, .55, 2.1]} color="#d4bf9d" />
      <Block at={[-.9, .65, .25]} size={[.8, .16, 1.9]} color="#365b51" />
      <Block at={[1.1, .45, .35]} size={[.12, .9, 1.8]} color="#526a63" />
      {[0, .65, 1.3].map((z, i) => <group key={i} position={[1.1, .97, z - .4]}><Block at={[0, 0, 0]} size={[.8, .07, .08]} color="#b6c0b4" />{[-.42, .42].map(dx => <Block key={dx} at={[dx, 0, 0]} size={[.18, .3, .3]} color="#344b45" />)}</group>)}
      <Block at={[0, .28, -1.3]} size={[3.5, .08, .6]} color="#e5d3ae" />
    </> : <>
      <Block at={[0, .8, .1]} size={[3.3, .12, 1.2]} color="#e3c9a2" />
      {[-1.3, 1.3].map(dx => <Block key={dx} at={[dx, .4, .1]} size={[.12, .8, .9]} color="#556a5b" />)}
      <Block at={[0, 1.2, .05]} size={[1, .7, .08]} color="#35554e" />
      <Block at={[0, 1.2, .1]} size={[.84, .52, .02]} color="#a5d7b8" />
      <Block at={[0, .89, .45]} size={[1.2, .04, .32]} color="#77948b" />
      <Block at={[-1.1, .99, .1]} size={[.24, .3, .24]} color="#f2e9cc" />
      <Block at={[1.8, .5, -1.2]} size={[.6, 1, .6]} color="#e9d9bb" />
      <mesh position={[1.8, 1.2, -1.2]} castShadow><icosahedronGeometry args={[.55, 0]} /><meshStandardMaterial color="#6b966b" /></mesh>
    </>}
    <Sign text={gym ? "02  THE LITTLE GYM" : "01  THE WORKSHOP"} position={[0, 3.2, -.6]} accent={gym ? "#346a55" : "#9b594a"} />
  </group>
}

function MeetingSpot() {
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .025, 4.7]} receiveShadow><circleGeometry args={[3.05, 48]} /><meshStandardMaterial color="#d6c4a1" /></mesh>
    <Block at={[0, .85, 4.8]} size={[2.1, .15, 1.2]} color="#b4865b" />
    <Block at={[0, .4, 4.8]} size={[.25, .8, .25]} color="#96714e" />
    <Block at={[0, .45, 6.15]} size={[3.1, .13, .52]} color="#b88e62" />
    <Block at={[-2.05, .45, 4.8]} size={[.5, .13, 2]} color="#b88e62" />
    <Block at={[2.05, .45, 4.8]} size={[.5, .13, 2]} color="#b88e62" />
    <mesh position={[0, 1.8, 4.8]}><cylinderGeometry args={[.045, .045, 3.6, 8]} /><meshStandardMaterial color="#ebe1c7" /></mesh>
    <mesh position={[0, 3.15, 4.8]} rotation={[0, .4, 0]} castShadow><coneGeometry args={[2.3, .8, 8]} /><meshStandardMaterial color="#e8b15f" flatShading side={THREE.DoubleSide} /></mesh>
    {[[-.65, .99, 4.6], [.7, .99, 4.9]].map((p, i) => <mesh key={i} position={p as [number, number, number]}><cylinderGeometry args={[.13, .12, .23, 10]} /><meshStandardMaterial color={i ? "#e4dfba" : "#a8bb9b"} /></mesh>)}
    <Sign text="03  GOOD COMPANY" position={[0, 4.05, 4.8]} accent="#8d6b36" />
  </group>
}

function LittlePerson({ color = "#284454" }: { color?: string }) {
  return <group>
    <Block at={[0, .76, 0]} size={[.56, .7, .34]} color={color} />
    <Block at={[0, 1.4, 0]} size={[.75, .72, .63]} color="#c99e7d" />
    <Block at={[0, 1.78, 0]} size={[.79, .17, .66]} color="#303b35" />
    {[-.17, .17].map(x => <group key={x}><Block at={[x, .24, 0]} size={[.21, .48, .25]} color="#394b46" /><Block at={[x, 1.43, .33]} size={[.07, .07, .025]} color="#263a35" /></group>)}
    <Block at={[0, 1.23, .33]} size={[.25, .035, .025]} color="#fff2d5" />
  </group>
}

function Friend({ index, invited }: { index: number; invited: boolean }) {
  const friend = FRIENDS[index], ref = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (!ref.current) return
    const goal = invited ? friend.seat : friend.point
    ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, goal.x, 3, delta)
    ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, goal.z, 3, delta)
  })
  return <group ref={ref} position={[friend.point.x, .06, friend.point.z]} scale={.7} rotation={[0, index === 1 ? -.5 : .35, 0]}><LittlePerson color={friend.color} /><Sign text={invited ? `${friend.name} / invited` : friend.name} position={[0, 2.3, 0]} small /></group>
}

function AvatarModel({ moving, action }: { moving: MutableRefObject<Player>; action: "idle" | "work" | "gym" | "friends" }) {
  const gltf = useLoader(GLTFLoader, "/game/kai-xun.glb")
  const model = useMemo(() => gltf.scene.clone(true), [gltf.scene])
  const parts = useMemo(() => ({ leftArm: model.getObjectByName("LeftArm"), rightArm: model.getObjectByName("RightArm"), leftLeg: model.getObjectByName("LeftLeg"), rightLeg: model.getObjectByName("RightLeg"), head: model.getObjectByName("HeadPivot") }), [model])
  useEffect(() => { model.traverse(object => { if (object instanceof THREE.Mesh) { object.castShadow = true; object.receiveShadow = true } }) }, [model])
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime, gait = moving.current.moving ? Math.sin(t * 11) * .45 : 0
    if (parts.leftLeg) parts.leftLeg.rotation.x = THREE.MathUtils.damp(parts.leftLeg.rotation.x, gait, 16, delta)
    if (parts.rightLeg) parts.rightLeg.rotation.x = THREE.MathUtils.damp(parts.rightLeg.rotation.x, -gait, 16, delta)
    if (parts.leftArm) { parts.leftArm.rotation.x = -gait * .8; parts.leftArm.rotation.z = action === "friends" ? -.25 : 0 }
    if (parts.rightArm) { parts.rightArm.rotation.x = gait * .8; parts.rightArm.rotation.z = action === "gym" ? 1.2 + Math.sin(t * 3) * .35 : action === "friends" ? 2.2 + Math.sin(t * 5) * .16 : 0 }
    if (parts.head) parts.head.rotation.y = moving.current.moving ? 0 : Math.sin(t * 1.4) * .06
  })
  return <primitive object={model} />
}

function PlayerController({ day, active, player, input, destination, onNearby }: WorldProps) {
  const group = useRef<THREE.Group>(null), route = useRef<Point[]>([]), lastNearby = useRef("")
  useEffect(() => { if (destination) route.current = findPath(player.current, destination.point) }, [destination, player])
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, .04), p = player.current
    let dx = 0, dz = 0
    if (active) {
      const manual = Math.hypot(input.current.x, input.current.z)
      if (manual > .05) {
        route.current = []
        // Convert screen directions into the world's isometric axes.
        dx = (input.current.x + input.current.z) / Math.SQRT2
        dz = (input.current.z - input.current.x) / Math.SQRT2
        const length = Math.hypot(dx, dz); dx /= length; dz /= length
      } else if (route.current.length) {
        const goal = route.current[0], distance = Math.hypot(goal.x - p.x, goal.z - p.z)
        if (distance < .13) route.current.shift()
        else { dx = (goal.x - p.x) / distance; dz = (goal.z - p.z) / distance }
      }
    }
    const next = moveWithCollision(p, dx * delta * 3.6, dz * delta * 3.6)
    p.moving = active && Math.hypot(next.x - p.x, next.z - p.z) > .0001
    if (p.moving) p.angle = Math.atan2(next.x - p.x, next.z - p.z)
    p.x = next.x; p.z = next.z
    if (group.current) {
      group.current.position.set(p.x, .08 + (p.moving ? Math.abs(Math.sin(performance.now() * .011)) * .035 : 0), p.z)
      const difference = Math.atan2(Math.sin(p.angle - group.current.rotation.y), Math.cos(p.angle - group.current.rotation.y))
      group.current.rotation.y += difference * Math.min(delta * 12, 1)
    }
    const nearby = nearbyInteraction(p, day), key = nearby ? `${nearby.kind}:${nearby.id}:${nearby.label}` : ""
    if (key !== lastNearby.current) { lastNearby.current = key; onNearby(nearby) }
  })
  // The avatar itself remains mounted while quests and overlays change.
  return <group ref={group} position={[START.x, .08, START.z]}><Suspense fallback={<LittlePerson />}><LiveAvatar player={player} active={active} day={day} /></Suspense></group>
}

function LiveAvatar({ player, active, day }: { player: MutableRefObject<Player>; active: boolean; day: DayState }) {
  const nearby = nearbyInteraction(player.current, day)
  const action = !active && nearby?.kind === "task" ? nearby.id as "work" | "gym" | "friends" : "idle"
  return <AvatarModel moving={player} action={action} />
}

function World({ onWalk, ...props }: WorldProps & { onWalk: (point: Point) => void }) {
  const { size, camera } = useThree()
  const focus = useRef(new THREE.Vector3(0, .2, 0))
  useEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return
    camera.zoom = size.width < 700 ? Math.max(24, Math.min(32, size.width / 13)) : Math.min(size.width / 30, size.height / 25)
    camera.updateProjectionMatrix()
  }, [camera, size])
  useFrame((_, delta) => {
    const target = size.width < 700 ? new THREE.Vector3(props.player.current.x, .2, props.player.current.z) : new THREE.Vector3(-1.3, .2, 1)
    focus.current.lerp(target, Math.min(delta * 3, 1))
    camera.position.set(focus.current.x + 17, focus.current.y + 21, focus.current.z + 21)
    camera.lookAt(focus.current)
  })
  useEffect(() => { props.onReady() }, [props.onReady])
  const groundClick = (event: ThreeEvent<PointerEvent>) => { if (props.active) { event.stopPropagation(); onWalk({ x: event.point.x, z: event.point.z }) } }
  return <>
    <color attach="background" args={["#aec6ba"]} />
    <ambientLight intensity={1.4} color="#fff4d9" />
    <hemisphereLight args={["#f5f0d6", "#84a58f", 1.2]} />
    <directionalLight position={[-7, 15, 7]} intensity={3} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={15} shadow-camera-bottom={-15} shadow-normalBias={.04} />
    <mesh position={[0, -.6, 0]} receiveShadow><boxGeometry args={[22.5, 1.2, 18]} /><meshStandardMaterial color="#b2a68d" /></mesh>
    <mesh position={[0, -.06, 0]} onPointerDown={groundClick} receiveShadow><boxGeometry args={[22, .12, 17.5]} /><meshStandardMaterial color="#93b18b" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .02, 0]} onPointerDown={groundClick} receiveShadow><planeGeometry args={[20.5, 2.2]} /><meshStandardMaterial color="#e8d9ba" /></mesh>
    {[-6, 6].map(x => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, .025, -1.5]} onPointerDown={groundClick} receiveShadow><planeGeometry args={[2.1, 3.1]} /><meshStandardMaterial color="#e8d9ba" /></mesh>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .02, 2.3]} onPointerDown={groundClick} receiveShadow><planeGeometry args={[2.2, 4.7]} /><meshStandardMaterial color="#e8d9ba" /></mesh>
    <Building /><Building gym /><MeetingSpot />
    {TREES.map(([x, z], index) => <Tree key={index} x={x} z={z} index={index} />)}
    {FRIENDS.map((friend, index) => <Friend key={friend.id} index={index} invited={props.day.invited.includes(friend.id)} />)}
    {TASKS.map(task => <mesh key={task.id} position={[task.point.x, .045, task.point.z]} rotation={[-Math.PI / 2, 0, 0]} onPointerDown={event => { event.stopPropagation(); if (props.active) onWalk(task.point) }}><ringGeometry args={[.53, .65, 32]} /><meshBasicMaterial color={props.day.completed.includes(task.id) ? "#568567" : "#fff3cf"} transparent opacity={.85} /></mesh>)}
    {Array.from({ length: 18 }, (_, i) => <group key={i} position={[-9.8 + (i % 9) * 2.45, .12, i < 9 ? -7.4 : 7.7]}><mesh castShadow><icosahedronGeometry args={[.22, 0]} /><meshStandardMaterial color={["#e7c576", "#d7b6a1", "#dce5bc"][i % 3]} /></mesh></group>)}
    <PlayerController {...props} />
  </>
}

export default function Neighborhood(props: WorldProps & { onWalk: (point: Point) => void }) {
  return <Canvas orthographic shadows dpr={[1, 1.5]} camera={{ position: [17, 21, 21], zoom: 30, near: .1, far: 100 }} gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }} onCreated={({ camera, gl }) => {
    camera.lookAt(0, .2, 0); gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.setClearColor("#aec6ba")
  }} fallback={<div className="game-canvas-fallback"><p>The 3D view is unavailable here.</p><button onClick={props.onUnavailable}>Play using the activity buttons</button></div>}>
    <World {...props} />
  </Canvas>
}
