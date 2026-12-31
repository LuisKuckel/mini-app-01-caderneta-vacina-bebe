// Implementação standalone da API da demo: mesma interface das server actions
// originais, mas persistindo tudo no navegador (localStorage). Nenhum dado
// sai do aparelho.

export interface Child {
  id: number; name: string; birthDate: string; sex: string;
  bloodType: string; pediatrician: string; healthPost: string;
}
export interface VaccineRecord {
  id: number; childId: number; vaccineKey: string; appliedDate: string;
  place: string; lot: string; professional: string; notes: string;
}
export interface Growth {
  id: number; childId: number; date: string;
  weightKg: number | null; heightCm: number | null; headCm: number | null;
  notes: string;
}
export interface Appointment {
  id: number; childId: number; date: string; time: string; place: string;
  reason: string; kind: string; status: string;
}
export interface Settings {
  family: string; city: string; theme: string; baseUrl: string;
  activeChildId: number | null;
}
export interface State {
  children: Child[];
  vaccines: VaccineRecord[];
  growth: Growth[];
  appointments: Appointment[];
  documents: Array<{ childId: number; docKey: string; done: boolean }>;
  settings: Settings;
}

const KEY = "caderneta-vacina-bebe:v1";

const emptySettings = (): Settings => ({
  family: "", city: "", theme: "verde", baseUrl: "", activeChildId: null,
});

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      if (parsed && Array.isArray(parsed.children)) return parsed;
    }
  } catch { /* armazenamento indisponível: segue com estado vazio */ }
  return { children: [], vaccines: [], growth: [], appointments: [], documents: [], settings: emptySettings() };
}

function save(state: State) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota/modo privado */ }
}

function nextId(rows: Array<{ id: number }>): number {
  return rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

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
  return new Date(base.getFullYear(), base.getMonth() + months, base.getDate() + extraDays);
}

function seedState(settings: Settings): State {
  const today = new Date();
  const aliceBirth = addMonths(today, -7, -12);
  const theoBirth = addMonths(today, -38, -5);
  const alice: Child = {
    id: 1, name: "Alice (demo)", birthDate: fmt(aliceBirth), sex: "Feminino", bloodType: "O+",
    pediatrician: "Dra. Camila Prado (demo)", healthPost: "UBS Jardim das Flores (demo)",
  };
  const theo: Child = {
    id: 2, name: "Theo (demo)", birthDate: fmt(theoBirth), sex: "Masculino", bloodType: "A+",
    pediatrician: "Dra. Camila Prado (demo)", healthPost: "UBS Jardim das Flores (demo)",
  };
  const vaccines: VaccineRecord[] = [];
  let vid = 1;
  for (const [key, months] of CALENDAR) {
    if (months <= 6) {
      vaccines.push({
        id: vid++, childId: alice.id, vaccineKey: key,
        appliedDate: fmt(addMonths(aliceBirth, months, months === 0 ? 0 : 2)),
        place: months === 0 ? "Maternidade (demo)" : "UBS Jardim das Flores (demo)",
        lot: `LOTE-DEMO-${months}`, professional: "Equipe de enfermagem (demo)",
        notes: months === 2 ? "Febre baixa no dia seguinte, passou sozinha (demo)." : "",
      });
    }
    if (months <= 15) {
      vaccines.push({
        id: vid++, childId: theo.id, vaccineKey: key,
        appliedDate: fmt(addMonths(theoBirth, months, months === 0 ? 0 : 3)),
        place: months === 0 ? "Maternidade (demo)" : "UBS Jardim das Flores (demo)",
        lot: `LOTE-DEMO-${months}`, professional: "Equipe de enfermagem (demo)", notes: "",
      });
    }
  }
  const growth: Growth[] = [
    { id: 1, childId: alice.id, date: fmt(aliceBirth), weightKg: 3.25, heightCm: 49, headCm: 34.5, notes: "Nascimento (demo)" },
    { id: 2, childId: alice.id, date: fmt(addMonths(aliceBirth, 2, 2)), weightKg: 5.4, heightCm: 57.5, headCm: 38.2, notes: "" },
    { id: 3, childId: alice.id, date: fmt(addMonths(aliceBirth, 4, 2)), weightKg: 6.6, heightCm: 62.8, headCm: 40.6, notes: "" },
    { id: 4, childId: alice.id, date: fmt(addMonths(aliceBirth, 6, 2)), weightKg: 7.5, heightCm: 66.4, headCm: 42.3, notes: "Consulta de rotina (demo)" },
    { id: 5, childId: theo.id, date: fmt(theoBirth), weightKg: 3.4, heightCm: 50, headCm: 35, notes: "Nascimento (demo)" },
    { id: 6, childId: theo.id, date: fmt(addMonths(theoBirth, 12, 3)), weightKg: 9.6, heightCm: 75.5, headCm: 46.2, notes: "" },
    { id: 7, childId: theo.id, date: fmt(addMonths(theoBirth, 24, 3)), weightKg: 12.3, heightCm: 87.8, headCm: 48.4, notes: "" },
    { id: 8, childId: theo.id, date: fmt(addMonths(theoBirth, 36, 3)), weightKg: 14.6, heightCm: 96.2, headCm: 49.6, notes: "Consulta de rotina (demo)" },
  ];
  const appointments: Appointment[] = [
    { id: 1, childId: alice.id, date: fmt(addMonths(today, 0, 6)), time: "09:30", place: "Clínica Vida Kids (demo)", reason: "Consulta de rotina com a pediatra", kind: "consulta", status: "agendada" },
    { id: 2, childId: alice.id, date: fmt(addMonths(today, 0, 13)), time: "08:00", place: "Laboratório Central (demo)", reason: "Exames de sangue de rotina", kind: "exame", status: "agendada" },
    { id: 3, childId: alice.id, date: fmt(addMonths(today, 0, -20)), time: "10:00", place: "Clínica Vida Kids (demo)", reason: "Consulta de rotina de 6 meses", kind: "consulta", status: "concluida" },
    { id: 4, childId: theo.id, date: fmt(addMonths(today, 0, 18)), time: "14:00", place: "Clínica Vida Kids (demo)", reason: "Consulta de rotina", kind: "consulta", status: "agendada" },
  ];
  const docKeys = ["certidao", "cpf", "cartao-sus", "caderneta", "plano-saude", "rg"];
  const documents = [
    ...docKeys.map((docKey) => ({ childId: alice.id, docKey, done: ["certidao", "cpf", "cartao-sus", "caderneta"].includes(docKey) })),
    ...docKeys.map((docKey) => ({ childId: theo.id, docKey, done: true })),
  ];
  return {
    children: [alice, theo], vaccines, growth, appointments, documents,
    settings: { ...settings, activeChildId: alice.id },
  };
}

type Ok = { ok: true };
const ok = (): Ok => ({ ok: true });

export const api = {
  async getState(_args: Record<string, never>): Promise<State> {
    const s = load();
    return {
      ...s,
      children: [...s.children].sort((a, b) => a.id - b.id),
      vaccines: [...s.vaccines].sort((a, b) => a.appliedDate.localeCompare(b.appliedDate)),
      growth: [...s.growth].sort((a, b) => a.date.localeCompare(b.date)),
      appointments: [...s.appointments].sort((a, b) => a.date.localeCompare(b.date)),
    };
  },

  async saveChild(args: Omit<Child, "id"> & { id?: number }): Promise<{ id: number }> {
    const s = load();
    const { id, ...values } = args;
    if (id) {
      s.children = s.children.map((c) => (c.id === id ? { ...c, ...values } : c));
      save(s);
      return { id };
    }
    const child: Child = { id: nextId(s.children), ...values };
    s.children.push(child);
    s.settings.activeChildId = child.id;
    save(s);
    return { id: child.id };
  },

  async deleteChild(args: { id: number }): Promise<Ok> {
    const s = load();
    s.children = s.children.filter((c) => c.id !== args.id);
    s.vaccines = s.vaccines.filter((v) => v.childId !== args.id);
    s.growth = s.growth.filter((g) => g.childId !== args.id);
    s.appointments = s.appointments.filter((a) => a.childId !== args.id);
    s.documents = s.documents.filter((d) => d.childId !== args.id);
    if (s.settings.activeChildId === args.id) s.settings.activeChildId = null;
    save(s);
    return ok();
  },

  async saveVaccineRecord(args: Omit<VaccineRecord, "id">): Promise<Ok> {
    const s = load();
    const found = s.vaccines.find((v) => v.childId === args.childId && v.vaccineKey === args.vaccineKey);
    if (found) Object.assign(found, args);
    else s.vaccines.push({ id: nextId(s.vaccines), ...args });
    save(s);
    return ok();
  },

  async deleteVaccineRecord(args: { childId: number; vaccineKey: string }): Promise<Ok> {
    const s = load();
    s.vaccines = s.vaccines.filter((v) => !(v.childId === args.childId && v.vaccineKey === args.vaccineKey));
    save(s);
    return ok();
  },

  async saveGrowth(args: Omit<Growth, "id"> & { id?: number }): Promise<Ok> {
    const s = load();
    const { id, ...values } = args;
    if (id) s.growth = s.growth.map((g) => (g.id === id ? { ...g, ...values } : g));
    else s.growth.push({ id: nextId(s.growth), ...values });
    save(s);
    return ok();
  },

  async deleteGrowth(args: { id: number }): Promise<Ok> {
    const s = load();
    s.growth = s.growth.filter((g) => g.id !== args.id);
    save(s);
    return ok();
  },

  async saveAppointment(args: Omit<Appointment, "id"> & { id?: number }): Promise<Ok> {
    const s = load();
    const { id, ...values } = args;
    if (id) s.appointments = s.appointments.map((a) => (a.id === id ? { ...a, ...values } : a));
    else s.appointments.push({ id: nextId(s.appointments), ...values });
    save(s);
    return ok();
  },

  async deleteAppointment(args: { id: number }): Promise<Ok> {
    const s = load();
    s.appointments = s.appointments.filter((a) => a.id !== args.id);
    save(s);
    return ok();
  },

  async toggleDocument(args: { childId: number; docKey: string; done: boolean }): Promise<Ok> {
    const s = load();
    const found = s.documents.find((d) => d.childId === args.childId && d.docKey === args.docKey);
    if (found) found.done = args.done;
    else s.documents.push({ ...args });
    save(s);
    return ok();
  },

  async saveSettings(args: Partial<Settings>): Promise<Settings> {
    const s = load();
    s.settings = { ...s.settings, ...args };
    save(s);
    return s.settings;
  },

  async seedDemo(_args: Record<string, never>): Promise<Ok> {
    const s = load();
    if (s.children.length === 0) save(seedState(s.settings));
    return ok();
  },

  async restoreDemo(_args: Record<string, never>): Promise<Ok> {
    const s = load();
    save(seedState(s.settings));
    return ok();
  },
};

export type ApiResponse<T, K extends keyof T> =
  T[K] extends (...args: never[]) => Promise<infer R> ? R : never;
