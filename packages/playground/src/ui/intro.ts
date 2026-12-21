import { clampDuration, makeBlock, TOUR_TIME, tourLook, type Block } from '@twist-space/react-bloub'

export const INTRO: Block[] = [
  { state: 'idle', duration: clampDuration('idle', TOUR_TIME + 0.3) },
  makeBlock('idle')
]

export const POSE_AT = 1

export const INTRO_GAZE = tourLook

export interface Arrivee {
  named: boolean
  gallery: boolean
  rechargement: boolean
  calme: boolean
}

export function introDue({ named, gallery, rechargement, calme }: Arrivee): boolean {
  if (named || gallery) return false
  if (rechargement || calme) return false
  return true
}
