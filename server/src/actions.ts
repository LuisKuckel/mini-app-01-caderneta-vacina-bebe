import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, eq } from "drizzle-orm";
import * as schema from "./schema";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data válida.");
const ok = z.object({ ok: z.literal(true) });

const childOut = z.object({
  id: z.number(), name: z.string(), birthDate: z.string(), sex: z.string(),
  bloodType: z.string(), pediatrician: z.string(), healthPost: z.string(),
});
const vaccineOut = z.object({
  id: z.number(), childId: z.number(), vaccineKey: z.string(), appliedDate: z.string(),
  place: z.string(), lot: z.string(), professional: z.string(), notes: z.string(),
});
const growthOut = z.object({
  id: z.number(), childId: z.number(), date: z.string(),
  weightKg: z.number().nullable(), heightCm: z.number().nullable(), headCm: z.number().nullable(),
  notes: z.string(),
});
const apptOut = z.object({
  id: z.number(), childId: z.number(), date: z.string(), time: z.string(), place: z.string(),
  reason: z.string(), kind: z.string(), status: z.string(),
});
const settingsOut = z.object({
  family: z.string(), city: z.string(), theme: z.string(), baseUrl: z.string(),
  activeChildId: z.number().nullable(),
});

async function loadSettings(ctx: Ctx): Promise<z.infer<typeof settingsOut>> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  const row = rows[0];
  if (!row) return { family: "", city: "", theme: "verde", baseUrl: "", activeChildId: null };
  return { family: row.family, city: row.city, theme: row.theme, baseUrl: row.baseUrl, activeChildId: row.activeChildId };
}

async function saveSettingsRow(ctx: Ctx, patch: Partial<z.infer<typeof settingsOut>>) {
  const db = ctx.db<typeof schema>();
  const current = await loadSettings(ctx);
  const next = { ...current, ...patch };
  await db.insert(schema.settings).values({ id: 1, ...next })
    .onConflictDoUpdate({ target: schema.settings.id, set: next });
  return next;
}

// Calendário (chave, meses de idade) — espelho do calendário exibido no cliente,
// usado só para semear a demonstração com datas relativas ao dia.
const CALENDAR: Array<[string, number]> = [
  ["bcg", 0], ["hepb-nascer", 0],
  ["penta-1", 2], ["vip-1", 2], ["rota-1", 2], ["pneumo-1", 2],
  ["menc-1", 3],
  ["penta-2", 4], ["vip-2", 4], ["rota-2", 4], ["pneumo-2", 4],
  ["menc-2", 5],
  ["penta-3", 6], ["vip-3", 6], ["influenza-1", 6], ["covid-1", 6],
  ["influenza-2", 7], ["covid-2", 7],
  ["febre-amarela-1", 9], ["covid-3", 9],
  ["pneumo-reforco", 12], ["menacwy", 12], ["scr-1", 12],
  ["dtp-reforco-1", 15], ["vip-reforco-1", 15], ["scr-2", 15], ["varicela-1", 15], ["hepa", 15],
  ["dtp-reforco-2", 48], ["vip-reforco-2", 48], ["varicela-2", 48], ["febre-amarela-reforco", 48],
];

function fmt(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function addMonths(base: Date, months: number, extraDays = 0): Date {
  const d = new Date(base.getFullYear(), base.getMonth() + months, base.getDate() + extraDays);
  return d;
}

async function seedDemo(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const today = new Date();
  const aliceBirth = addMonths(today, -7, -12);
  const theoBirth = addMonths(today, -38, -5);

  const [alice] = await db.insert(schema.children).values({
    name: "Alice (demo)", birthDate: fmt(aliceBirth), sex: "Feminino", bloodType: "O+",
    pediatrician: "Dra. Camila Prado (demo)", healthPost: "UBS Jardim das Flores (demo)",
  }).returning();
  const [theo] = await db.insert(schema.children).values({
    name: "Theo (demo)", birthDate: fmt(theoBirth), sex: "Masculino", bloodType: "A+",
    pediatrician: "Dra. Camila Prado (demo)", healthPost: "UBS Jardim das Flores (demo)",
  }).returning();
  if (!alice || !theo) throw new Error("Falha ao semear a demonstração.");

  const vaccineRows: Array<typeof schema.vaccineRecords.$inferInsert> = [];
  for (const [key, months] of CALENDAR) {
    if (months <= 6) {
      vaccineRows.push({
        childId: alice.id, vaccineKey: key,
        appliedDate: fmt(addMonths(aliceBirth, months, months === 0 ? 0 : 2)),
        place: months === 0 ? "Maternidade (demo)" : "UBS Jardim das Flores (demo)",
        lot: `LOTE-DEMO-${months}`, professional: "Equipe de enfermagem (demo)",
        notes: months === 2 ? "Febre baixa no dia seguinte, passou sozinha (demo)." : "",
      });
    }
    if (months <= 15) {
      vaccineRows.push({
        childId: theo.id, vaccineKey: key,
        appliedDate: fmt(addMonths(theoBirth, months, months === 0 ? 0 : 3)),
        place: months === 0 ? "Maternidade (demo)" : "UBS Jardim das Flores (demo)",
        lot: `LOTE-DEMO-${months}`, professional: "Equipe de enfermagem (demo)", notes: "",
      });
    }
  }
  await db.insert(schema.vaccineRecords).values(vaccineRows);

  await db.insert(schema.growthRecords).values([
    { childId: alice.id, date: fmt(aliceBirth), weightKg: 3.25, heightCm: 49, headCm: 34.5, notes: "Nascimento (demo)" },
    { childId: alice.id, date: fmt(addMonths(aliceBirth, 2, 2)), weightKg: 5.4, heightCm: 57.5, headCm: 38.2, notes: "" },
    { childId: alice.id, date: fmt(addMonths(aliceBirth, 4, 2)), weightKg: 6.6, heightCm: 62.8, headCm: 40.6, notes: "" },
    { childId: alice.id, date: fmt(addMonths(aliceBirth, 6, 2)), weightKg: 7.5, heightCm: 66.4, headCm: 42.3, notes: "Consulta de rotina (demo)" },
    { childId: theo.id, date: fmt(theoBirth), weightKg: 3.4, heightCm: 50, headCm: 35, notes: "Nascimento (demo)" },
    { childId: theo.id, date: fmt(addMonths(theoBirth, 12, 3)), weightKg: 9.6, heightCm: 75.5, headCm: 46.2, notes: "" },
    { childId: theo.id, date: fmt(addMonths(theoBirth, 24, 3)), weightKg: 12.3, heightCm: 87.8, headCm: 48.4, notes: "" },
    { childId: theo.id, date: fmt(addMonths(theoBirth, 36, 3)), weightKg: 14.6, heightCm: 96.2, headCm: 49.6, notes: "Consulta de rotina (demo)" },
  ]);

  await db.insert(schema.appointments).values([
    { childId: alice.id, date: fmt(addMonths(today, 0, 6)), time: "09:30", place: "Clínica Vida Kids (demo)", reason: "Consulta de rotina com a pediatra", kind: "consulta", status: "agendada" },
    { childId: alice.id, date: fmt(addMonths(today, 0, 13)), time: "08:00", place: "Laboratório Central (demo)", reason: "Exames de sangue de rotina", kind: "exame", status: "agendada" },
    { childId: alice.id, date: fmt(addMonths(today, 0, -20)), time: "10:00", place: "Clínica Vida Kids (demo)", reason: "Consulta de rotina de 6 meses", kind: "consulta", status: "concluida" },
    { childId: theo.id, date: fmt(addMonths(today, 0, 18)), time: "14:00", place: "Clínica Vida Kids (demo)", reason: "Consulta de rotina", kind: "consulta", status: "agendada" },
  ]);

  const docKeys = ["certidao", "cpf", "cartao-sus", "caderneta", "plano-saude", "rg"];
  await db.insert(schema.documents).values([
    ...docKeys.map((docKey) => ({ childId: alice.id, docKey, done: ["certidao", "cpf", "cartao-sus", "caderneta"].includes(docKey) ? 1 : 0 })),
    ...docKeys.map((docKey) => ({ childId: theo.id, docKey, done: 1 })),
  ]);

  await saveSettingsRow(ctx, { activeChildId: alice.id });
}

export const Actions = {
  getState: defineAction({
    description: "Carrega crianças, vacinas, crescimento, consultas, documentos e personalização salvos.",
    request: z.object({}),
    response: z.object({
      children: z.array(childOut),
      vaccines: z.array(vaccineOut),
      growth: z.array(growthOut),
      appointments: z.array(apptOut),
      documents: z.array(z.object({ childId: z.number(), docKey: z.string(), done: z.boolean() })),
      settings: settingsOut,
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [children, vaccines, growth, appointments, documents, settings] = await Promise.all([
        db.select().from(schema.children).orderBy(asc(schema.children.id)),
        db.select().from(schema.vaccineRecords).orderBy(asc(schema.vaccineRecords.appliedDate)),
        db.select().from(schema.growthRecords).orderBy(asc(schema.growthRecords.date)),
        db.select().from(schema.appointments).orderBy(asc(schema.appointments.date)),
        db.select().from(schema.documents),
        loadSettings(ctx),
      ]);
      return {
        children: children.map((c) => ({
          id: c.id, name: c.name, birthDate: c.birthDate, sex: c.sex, bloodType: c.bloodType,
          pediatrician: c.pediatrician, healthPost: c.healthPost,
        })),
        vaccines,
        growth,
        appointments,
        documents: documents.map((d) => ({ childId: d.childId, docKey: d.docKey, done: d.done === 1 })),
        settings,
      };
    },
  }),

  saveChild: defineAction({
    description: "Cadastra ou atualiza o perfil de uma criança.",
    request: z.object({
      id: z.number().int().positive().optional(),
      name: z.string().trim().min(1, "Informe o nome da criança.").max(80),
      birthDate: dateStr,
      sex: z.string().max(20).default(""),
      bloodType: z.string().max(10).default(""),
      pediatrician: z.string().max(100).default(""),
      healthPost: z.string().max(120).default(""),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const { id, ...values } = args;
      let childId = id;
      if (id) {
        await db.update(schema.children).set(values).where(eq(schema.children.id, id));
      } else {
        const [row] = await db.insert(schema.children).values(values).returning();
        if (!row) throw new Error("Não foi possível cadastrar a criança.");
        childId = row.id;
        await saveSettingsRow(ctx, { activeChildId: row.id });
      }
      ctx.invalidateQueries();
      return { id: childId ?? 0 };
    },
  }),

  deleteChild: defineAction({
    description: "Exclui uma criança e todos os registros dela.",
    request: z.object({ id: z.number().int().positive() }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      await db.batch([
        db.delete(schema.vaccineRecords).where(eq(schema.vaccineRecords.childId, args.id)),
        db.delete(schema.growthRecords).where(eq(schema.growthRecords.childId, args.id)),
        db.delete(schema.appointments).where(eq(schema.appointments.childId, args.id)),
        db.delete(schema.documents).where(eq(schema.documents.childId, args.id)),
        db.delete(schema.children).where(eq(schema.children.id, args.id)),
      ]);
      const settings = await loadSettings(ctx);
      if (settings.activeChildId === args.id) await saveSettingsRow(ctx, { activeChildId: null });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveVaccineRecord: defineAction({
    description: "Registra ou atualiza a aplicação de uma vacina do calendário.",
    request: z.object({
      childId: z.number().int().positive(),
      vaccineKey: z.string().min(1).max(60),
      appliedDate: dateStr,
      place: z.string().max(120).default(""),
      lot: z.string().max(60).default(""),
      professional: z.string().max(100).default(""),
      notes: z.string().max(500).default(""),
    }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.vaccineRecords)
        .where(eq(schema.vaccineRecords.childId, args.childId));
      const found = existing.find((r) => r.vaccineKey === args.vaccineKey);
      if (found) {
        await db.update(schema.vaccineRecords).set(args).where(eq(schema.vaccineRecords.id, found.id));
      } else {
        await db.insert(schema.vaccineRecords).values(args);
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteVaccineRecord: defineAction({
    description: "Remove o registro de aplicação de uma vacina.",
    request: z.object({ childId: z.number().int().positive(), vaccineKey: z.string().min(1).max(60) }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.vaccineRecords)
        .where(eq(schema.vaccineRecords.childId, args.childId));
      const found = rows.find((r) => r.vaccineKey === args.vaccineKey);
      if (found) await db.delete(schema.vaccineRecords).where(eq(schema.vaccineRecords.id, found.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveGrowth: defineAction({
    description: "Registra ou atualiza peso, altura e perímetro cefálico.",
    request: z.object({
      id: z.number().int().positive().optional(),
      childId: z.number().int().positive(),
      date: dateStr,
      weightKg: z.number().positive().max(80).nullable().default(null),
      heightCm: z.number().positive().max(160).nullable().default(null),
      headCm: z.number().positive().max(80).nullable().default(null),
      notes: z.string().max(300).default(""),
    }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      const { id, ...values } = args;
      if (id) await db.update(schema.growthRecords).set(values).where(eq(schema.growthRecords.id, id));
      else await db.insert(schema.growthRecords).values(values);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteGrowth: defineAction({
    description: "Exclui um registro de crescimento.",
    request: z.object({ id: z.number().int().positive() }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.growthRecords).where(eq(schema.growthRecords.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveAppointment: defineAction({
    description: "Agenda ou atualiza uma consulta ou exame.",
    request: z.object({
      id: z.number().int().positive().optional(),
      childId: z.number().int().positive(),
      date: dateStr,
      time: z.string().max(5).default(""),
      place: z.string().max(120).default(""),
      reason: z.string().trim().min(1, "Informe o motivo.").max(160),
      kind: z.enum(["consulta", "exame", "vacina", "outro"]).default("consulta"),
      status: z.enum(["agendada", "concluida", "cancelada"]).default("agendada"),
    }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      const { id, ...values } = args;
      if (id) await db.update(schema.appointments).set(values).where(eq(schema.appointments.id, id));
      else await db.insert(schema.appointments).values(values);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteAppointment: defineAction({
    description: "Exclui uma consulta ou exame.",
    request: z.object({ id: z.number().int().positive() }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.appointments).where(eq(schema.appointments.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  toggleDocument: defineAction({
    description: "Marca ou desmarca um documento da criança no checklist.",
    request: z.object({
      childId: z.number().int().positive(),
      docKey: z.string().min(1).max(60),
      done: z.boolean(),
    }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.documents)
        .where(eq(schema.documents.childId, args.childId));
      const found = rows.find((r) => r.docKey === args.docKey);
      if (found) {
        await db.update(schema.documents).set({ done: args.done ? 1 : 0 })
          .where(eq(schema.documents.id, found.id));
      } else {
        await db.insert(schema.documents).values({ childId: args.childId, docKey: args.docKey, done: args.done ? 1 : 0 });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveSettings: defineAction({
    description: "Salva personalização (família, cidade, cor, link público base) e criança ativa.",
    request: z.object({
      family: z.string().max(100).optional(),
      city: z.string().max(80).optional(),
      theme: z.string().max(30).optional(),
      baseUrl: z.string().max(500).optional(),
      activeChildId: z.number().int().positive().nullable().optional(),
    }),
    response: settingsOut,
    async handler(ctx, args) {
      const next = await saveSettingsRow(ctx, args);
      ctx.invalidateQueries();
      return next;
    },
  }),

  seedDemo: defineAction({
    description: "Semeia os dados fictícios da demonstração apenas se ainda não houver crianças.",
    request: z.object({}),
    response: ok,
    async handler(ctx): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.children).limit(1);
      if (existing.length === 0) await seedDemo(ctx);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  restoreDemo: defineAction({
    description: "Apaga os dados atuais e restaura a demonstração fictícia (mantém o link público base).",
    request: z.object({}),
    response: ok,
    async handler(ctx): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      await db.batch([
        db.delete(schema.vaccineRecords),
        db.delete(schema.growthRecords),
        db.delete(schema.appointments),
        db.delete(schema.documents),
        db.delete(schema.children),
      ]);
      await seedDemo(ctx);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
