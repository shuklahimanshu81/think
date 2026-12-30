import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const visits = sqliteTable("visits", {
  browser: text("browser").primaryKey(),
  wrote: integer("wrote").notNull().default(0),
  voice: integer("voice").notNull().default(0),
  finished: integer("finished").notNull().default(0),
});
