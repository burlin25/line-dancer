import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const songRequests = sqliteTable("song_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  song: text("song").notNull(),
  artist: text("artist").notNull(),
  requestKey: text("request_key").notNull(),
  submittedAt: text("submitted_at").notNull(),
}, table => [uniqueIndex("song_requests_key").on(table.requestKey)]);
