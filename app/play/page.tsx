import type { Metadata } from "next"
import PlayClient from "@/components/game/play-client"
import "./play.css"

export const metadata: Metadata = {
  title: "A Day with Kai Xun / A tiny playable afternoon",
  description: "Wander a little neighborhood with Kai Xun. Build a feature, get a workout in, and make time for friends in a small 3D browser game.",
}

export default function PlayPage() {
  return <PlayClient />
}
