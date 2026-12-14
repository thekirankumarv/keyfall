import { createContext, useContext } from 'react'
import type { Sound } from '../audio/sound'

export const SoundContext = createContext<Sound | null>(null)

export function useSound(): Sound {
  const sound = useContext(SoundContext)
  if (!sound) throw new Error('useSound must be used inside SoundContext')
  return sound
}
