import type { TierId } from './tiers'

export const WORDS: Record<TierId, readonly string[]> = {
  basic: [
    'run', 'hit', 'go up', 'fox', 'map', 'sky', 'box', 'cap', 'jet', 'war', 'zap', 'ion', 'dot', 'key',
    'lid', 'owl', 'pin', 'rod', 'tap', 'van', 'web', 'yak', 'elk', 'bat', 'nut', 'gem', 'hex', 'arc',
    'ash', 'cog', 'fin', 'hub', 'ink', 'kit', 'get in', 'dig in', 'move on', 'lay low', 'run far',
    'cut off', 'aim up', 'tag on', 'fire at', 'duck down', 'stay put', 'hold on', 'quiet', 'zone in',
  ],
  inter: [
    'Hold Fire', 'Move Left', 'Radar', 'Bravo Team', 'Cover Me', 'Delta', 'Echo Squad', 'Flank Right',
    'Get Down', 'Hotel', 'Iron Wall', 'Jump Jet', 'Kilo', 'Lima Zone', 'Mortar', 'Night Ops', 'Oscar',
    'Push Up', 'Quick Strike', 'Reload Now', 'Smoke Out', 'Tango Down', 'Under Fire', 'Victor',
    'Watch Out', 'X Ray', 'Yankee', 'Zulu Six', 'bullet', 'rocket', 'shield up', 'target', 'armor',
    'drone', 'engine', 'flare out', 'grenade', 'hunter', 'impact', 'laser', 'medic', 'nitro', 'plasma',
    'sniper', 'turret', 'uplink', 'vector',
  ],
  pro: [
    'Overdrive!', 'M4-Carbine', 'Hold Fire, Now!', 'Re-Load', 'x9.Delta', '{Shield}', 'Ghost_Ops',
    'Zone-42', 'Quick:Scope', 'Black$Hawk', 'Uplink #7', 'Vortex?', 'Code: Red', 'Jet-Pack', 'Kill.Feed',
    'Last Stand!', 'Echo(3)', 'Frag_Out', 'Ion Cannon 2', 'Titan_X', 'Alpha & Omega', 'Sector 7-G',
    'Under~Fire', 'Prime[1]', 'Wraith-0', 'Fall Back #2', 'Doors: 3, 4', 'Bravo 6, Go!', 'Nova = 99%',
    "Gate's Open",
  ],
}

export function pickWord(
  pool: readonly string[],
  active: readonly string[],
  random: () => number = Math.random,
  fits: (word: string) => boolean = () => true,
): string {
  const usedInitials = new Set(active.map((word) => word[0]))
  const fresh = pool.filter((word) => !usedInitials.has(word[0]) && !active.includes(word))
  const fitting = fresh.filter(fits)
  const candidates = fitting.length > 0 ? fitting : fresh.length > 0 ? fresh : pool
  return candidates[Math.floor(random() * candidates.length)]
}
