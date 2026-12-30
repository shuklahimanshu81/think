import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const visits = sqliteTable("visits", {
  browser: text("browser").primaryKey(),
  wrote: integer("wrote").notNull().default(0),
  voice: integer("voice").notNull().default(0),
  finished: integer("finished").notNull().default(0),
});
export const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  sealed: text("sealed").notNull(),
  updated: integer("updated").notNull(),
});
export const writing = sqliteTable("writing", {
  id: text("id").primaryKey(),
  content: text("content").notNull(),
  updated: integer("updated").notNull(),
});
