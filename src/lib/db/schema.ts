import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  pgEnum,
  uuid,
  smallint,
} from 'drizzle-orm/pg-core'

// ─── Enums ────────────────────────────────────────────────────────────────────

export const caravanStatusEnum = pgEnum('caravan_status', [
  'pending',    // waiting for all members to confirm
  'active',     // in progress
  'completed',  // all days done, archive generated
  'cancelled',
])

export const memberStatusEnum = pgEnum('member_status', [
  'invited',
  'confirmed',
  'declined',
])

export const reactionTypeEnum = pgEnum('reaction_type', [
  'campfire',   // warm appreciation
  'compass',    // "this made me want to explore"
  'wave',       // "thinking of you"
  'star',       // "this is going in the archive"
])

export const journeyThemeEnum = pgEnum('journey_theme', [
  'open_road',    // rolling hills, warm amber + sage
  'city_week',    // urban, deep navy + brick
  'into_the_wild', // forest, deep green + sky blue
  'town_village', // cobblestone, dusty rose + cream
])

// ─── Users ────────────────────────────────────────────────────────────────────

// Extends Supabase auth.users — one row per authenticated user
export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(), // matches auth.users.id
  username: text('username').notNull().unique(),
  avatarIndex: smallint('avatar_index').notNull().default(0), // 0-7, maps to pixel art sprite
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// ─── Caravans ─────────────────────────────────────────────────────────────────

export const caravans = pgTable('caravans', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  theme: journeyThemeEnum('theme').notNull().default('open_road'),
  durationDays: smallint('duration_days').notNull().default(7), // 5, 7, or 10
  status: caravanStatusEnum('status').notNull().default('pending'),
  creatorId: uuid('creator_id').notNull().references(() => profiles.id),
  startsAt: timestamp('starts_at').notNull(),
  endsAt: timestamp('ends_at').notNull(),
  archiveGeneratedAt: timestamp('archive_generated_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ─── Caravan Members ──────────────────────────────────────────────────────────

export const caravanMembers = pgTable('caravan_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  caravanId: uuid('caravan_id').notNull().references(() => caravans.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => profiles.id),
  status: memberStatusEnum('status').notNull().default('invited'),
  confirmedAt: timestamp('confirmed_at'),
  inviteToken: text('invite_token').unique(), // for deep-link invites
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ─── Prompts ──────────────────────────────────────────────────────────────────

// Daily prompts, curated per theme
export const prompts = pgTable('prompts', {
  id: uuid('id').primaryKey().defaultRandom(),
  theme: journeyThemeEnum('theme').notNull(),
  title: text('title').notNull(),           // short label: "The Hidden Green"
  body: text('body').notNull(),             // full prompt: "Find something beautiful that most people walk past"
  previewHint: text('preview_hint'),        // evening preview text: "Tomorrow: find your favourite window"
  sortOrder: integer('sort_order').notNull().default(0),
})

// Which prompt is assigned to which day of a caravan
export const caravanDays = pgTable('caravan_days', {
  id: uuid('id').primaryKey().defaultRandom(),
  caravanId: uuid('caravan_id').notNull().references(() => caravans.id, { onDelete: 'cascade' }),
  dayNumber: smallint('day_number').notNull(), // 1-indexed
  promptId: uuid('prompt_id').notNull().references(() => prompts.id),
  unlocksAt: timestamp('unlocks_at').notNull(),  // 8am user's local time (stored as UTC)
  previewAt: timestamp('preview_at').notNull(),  // 9pm previous evening
})

// ─── Posts ────────────────────────────────────────────────────────────────────

export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  caravanId: uuid('caravan_id').notNull().references(() => caravans.id, { onDelete: 'cascade' }),
  dayNumber: smallint('day_number').notNull(),
  userId: uuid('user_id').notNull().references(() => profiles.id),
  photoUrl: text('photo_url').notNull(),    // Supabase Storage URL
  photoPath: text('photo_path').notNull(),  // storage path for deletion
  caption: text('caption'),                // max 140 chars
  city: text('city'),                      // city-level location, opt-in
  editableUntil: timestamp('editable_until').notNull(), // postedAt + 30min
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// ─── Reactions ────────────────────────────────────────────────────────────────

export const reactions = pgTable('reactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => profiles.id),
  type: reactionTypeEnum('type').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ─── Comments ────────────────────────────────────────────────────────────────

export const comments = pgTable('comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => profiles.id),
  body: text('body').notNull(), // max 200 chars
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ─── Nudges ───────────────────────────────────────────────────────────────────

// Tracks daily nudges to prevent more than 1 per sender/target/day
export const nudges = pgTable('nudges', {
  id: uuid('id').primaryKey().defaultRandom(),
  caravanId: uuid('caravan_id').notNull().references(() => caravans.id, { onDelete: 'cascade' }),
  senderId: uuid('sender_id').notNull().references(() => profiles.id),
  targetId: uuid('target_id').notNull().references(() => profiles.id),
  dayNumber: smallint('day_number').notNull(),
  sentAt: timestamp('sent_at').defaultNow().notNull(),
})

// ─── Archives ─────────────────────────────────────────────────────────────────

export const archives = pgTable('archives', {
  id: uuid('id').primaryKey().defaultRandom(),
  caravanId: uuid('caravan_id').notNull().references(() => caravans.id).unique(),
  imageUrl: text('image_url'),      // generated composite PNG in Supabase Storage
  imagePath: text('image_path'),
  isPublic: boolean('is_public').notNull().default(true), // public web link
  generatedAt: timestamp('generated_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ─── Types ────────────────────────────────────────────────────────────────────

export type Profile = typeof profiles.$inferSelect
export type Caravan = typeof caravans.$inferSelect
export type CaravanMember = typeof caravanMembers.$inferSelect
export type Prompt = typeof prompts.$inferSelect
export type CaravanDay = typeof caravanDays.$inferSelect
export type Post = typeof posts.$inferSelect
export type Reaction = typeof reactions.$inferSelect
export type Comment = typeof comments.$inferSelect
export type Archive = typeof archives.$inferSelect
