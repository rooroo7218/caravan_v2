// ─── Pixel avatars ────────────────────────────────────────────────────────────
// 8 base pixel art characters (referenced by index, assets in /public/avatars/)
export const AVATAR_COUNT = 8
export const AVATAR_NAMES = [
  'Wanderer',
  'Scout',
  'Drifter',
  'Rover',
  'Pilgrim',
  'Rambler',
  'Trekker',
  'Wayfarer',
]

// ─── Journey themes ───────────────────────────────────────────────────────────
export const THEMES = {
  open_road: {
    label: 'Open Road',
    description: 'Rolling hills, winding highway, golden hour',
    palette: { primary: '#c8762a', secondary: '#7a9c5e', bg: '#faf3e8' },
  },
  city_week: {
    label: 'City Week',
    description: 'Urban grid, rooftops, bridges',
    palette: { primary: '#2a3a5e', secondary: '#c8603a', bg: '#f5f0ec' },
  },
  into_the_wild: {
    label: 'Into the Wild',
    description: 'Forest, rivers, mountain peaks',
    palette: { primary: '#2a5e3a', secondary: '#5a8eb0', bg: '#eef5f0' },
  },
  town_village: {
    label: 'Town & Village',
    description: 'Cobblestone streets, market squares',
    palette: { primary: '#c87a8a', secondary: '#b0987a', bg: '#fdf3ef' },
  },
} as const

// ─── Caravan durations ────────────────────────────────────────────────────────
export const DURATIONS = [5, 7, 10] as const
export const DEFAULT_DURATION = 7

// ─── Crew limits ──────────────────────────────────────────────────────────────
export const MIN_CREW = 2
export const MAX_CREW = 8

// ─── Reactions ────────────────────────────────────────────────────────────────
export const REACTIONS = {
  campfire: { label: 'Campfire', emoji: '🔥', description: 'Warm appreciation' },
  compass:  { label: 'Compass',  emoji: '🧭', description: 'This made me want to explore' },
  wave:     { label: 'Wave',     emoji: '👋', description: 'Thinking of you' },
  star:     { label: 'Star',     emoji: '⭐', description: 'This is going in the archive' },
} as const

// ─── Timing ───────────────────────────────────────────────────────────────────
export const PROMPT_UNLOCK_HOUR = 8    // 8am local
export const PROMPT_PREVIEW_HOUR = 21  // 9pm local
export const POST_EDIT_WINDOW_MINUTES = 30
export const INVITE_EXPIRY_HOURS = 24

// ─── Storage buckets ──────────────────────────────────────────────────────────
export const STORAGE_BUCKETS = {
  posts: 'post-photos',
  archives: 'archives',
} as const

// ─── Prompt names (charming generated caravan names) ─────────────────────────
export const GENERATED_NAMES = [
  'The August Wander',
  'Sunday Road Crew',
  'The Golden Hour Gang',
  'Somewhere Out There',
  'The Long Way Round',
  'Good Company',
  'Miles Apart',
  'The Open Road Collective',
  'Wandering Together',
  'The Slow Journey',
]
