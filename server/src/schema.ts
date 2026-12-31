import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const children = sqliteTable("children", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  birthDate: text("birth_date").notNull(),
  sex: text("sex").notNull().default(""),
  bloodType: text("blood_type").notNull().default(""),
  pediatrician: text("pediatrician").notNull().default(""),
  healthPost: text("health_post").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const vaccineRecords = sqliteTable("vaccine_records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  childId: integer("child_id").notNull(),
  vaccineKey: text("vaccine_key").notNull(),
  appliedDate: text("applied_date").notNull(),
  place: text("place").notNull().default(""),
  lot: text("lot").notNull().default(""),
  professional: text("professional").notNull().default(""),
  notes: text("notes").notNull().default(""),
});

export const growthRecords = sqliteTable("growth_records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  childId: integer("child_id").notNull(),
  date: text("date").notNull(),
  weightKg: real("weight_kg"),
  heightCm: real("height_cm"),
  headCm: real("head_cm"),
  notes: text("notes").notNull().default(""),
});

export const appointments = sqliteTable("appointments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  childId: integer("child_id").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull().default(""),
  place: text("place").notNull().default(""),
  reason: text("reason").notNull(),
  kind: text("kind", { enum: ["consulta", "exame", "vacina", "outro"] }).notNull().default("consulta"),
  status: text("status", { enum: ["agendada", "concluida", "cancelada"] }).notNull().default("agendada"),
});

export const documents = sqliteTable("documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  childId: integer("child_id").notNull(),
  docKey: text("doc_key").notNull(),
  done: integer("done").notNull().default(0),
});

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  family: text("family").notNull().default(""),
  city: text("city").notNull().default(""),
  theme: text("theme").notNull().default("verde"),
  baseUrl: text("base_url").notNull().default(""),
  activeChildId: integer("active_child_id"),
});
