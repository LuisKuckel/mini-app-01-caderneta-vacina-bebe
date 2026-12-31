import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();
import {
  CALENDAR, DOCUMENTS, addMonthsTo, ageLabel, ageMonthsAt, diffDays, displayDate,
  monthLabel, todayStr, type VaccineDose,
} from "./calendar";

type State = ApiResponse<typeof api, "getState">;
type Child = State["children"][number];
type VaccineRecord = State["vaccines"][number];
type Growth = State["growth"][number];
type Appointment = State["appointments"][number];
type Tab = "inicio" | "vacinas" | "crescimento" | "consultas" | "personalizar";
type DoseStatus = "aplicada" | "atrasada" | "proxima" | "pendente";

interface DoseView {
  dose: VaccineDose;
  dueDate: string;
  status: DoseStatus;
  record?: VaccineRecord;
}

const THEMES: Record<string, { label: string; accent: string; soft: string }> = {
  verde: { label: "Verde menta", accent: "#0e7c6b", soft: "#d9efe8" },
  rosa: { label: "Rosa bebê", accent: "#c2457d", soft: "#fbe3ee" },
  azul: { label: "Azul céu", accent: "#2563eb", soft: "#dbeafe" },
  roxo: { label: "Roxo lavanda", accent: "#7c3aed", soft: "#ede9fe" },
  laranja: { label: "Laranja coral", accent: "#ea580c", soft: "#ffedd5" },
};

function urlParams(): { family: string; city: string; theme: string } {
  try {
    const search = new URLSearchParams(window.location.search);
    const hash = window.location.hash.includes("?")
      ? new URLSearchParams(window.location.hash.slice(window.location.hash.indexOf("?") + 1))
      : new URLSearchParams();
    const get = (...keys: string[]) => {
      for (const k of keys) {
        const v = search.get(k) ?? hash.get(k);
        if (v) return v.trim();
      }
      return "";
    };
    return {
      family: get("familia", "family", "responsavel", "nome"),
      city: get("cidade", "city"),
      theme: get("cor", "theme", "tema").toLowerCase(),
    };
  } catch {
    return { family: "", city: "", theme: "" };
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
}

const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text)] outline-none focus:border-[var(--accent)]";
const labelCls = "block text-sm font-bold text-[var(--text)] mb-1";
const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 font-extrabold text-[var(--on-accent)] disabled:opacity-50 min-h-11";
const btnGhost = "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 font-bold text-[var(--text)] disabled:opacity-50 min-h-11";
const btnSmall = "inline-flex items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-bold text-[var(--text)] min-h-9";

function Icon({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const ICONS = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  shield: "M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z M9 12l2 2 4-4",
  chart: "M4 20V10 M10 20V4 M16 20v-8 M22 20H2",
  calendar: "M5 5h14v16H5z M5 10h14 M8 3v4 M16 3v4",
  palette: "M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-1.5.5-2.5S17 15 18.5 15A3.5 3.5 0 0 0 21 11.5C21 6.8 17 3 12 3z",
  plus: "M12 5v14 M5 12h14",
  check: "M4 12.5 9.5 18 20 6.5",
  alert: "M12 3 2 20h20z M12 10v5 M12 18.2v.3",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2",
  doc: "M7 3h7l5 5v13H7z M14 3v5h5",
  copy: "M9 9h11v12H9z M5 15H4V3h11v1",
  printer: "M7 8V3h10v5 M7 17H4V8h16v9h-3 M7 14h10v7H7z",
};

function StatusChip({ status }: { status: DoseStatus }) {
  const map: Record<DoseStatus, { label: string; cls: string }> = {
    aplicada: { label: "Aplicada", cls: "bg-[var(--accent-soft)] text-[var(--accent)]" },
    atrasada: { label: "Atrasada", cls: "bg-[var(--danger-soft)] text-[var(--danger)]" },
    proxima: { label: "Próxima", cls: "bg-[var(--warn-soft)] text-[var(--warn)]" },
    pendente: { label: "Pendente", cls: "bg-[var(--surface-alt)] text-[var(--dim)]" },
  };
  const s = map[status];
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${s.cls}`}>{s.label}</span>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--surface)] p-5 pb-safe sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-black text-[var(--text)]">{title}</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-alt)] text-xl font-bold text-[var(--text)]">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-sm font-bold text-[var(--danger)]">{msg}</p> : null;
}

type ModalState =
  | { kind: "child"; child?: Child }
  | { kind: "vaccine"; doseView: DoseView }
  | { kind: "growth"; record?: Growth }
  | { kind: "appointment"; record?: Appointment }
  | { kind: "confirm"; title: string; message: string; actionLabel: string; run: () => void }
  | null;

export function App() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("inicio");
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [vaccineFilter, setVaccineFilter] = useState<"todas" | "pendentes" | "atrasadas" | "aplicadas">("todas");
  const [metric, setMetric] = useState<"weightKg" | "heightCm" | "headCm">("weightKg");
  const url = useMemo(urlParams, []);
  const [themeKey, setThemeKey] = useState<string>(THEMES[url.theme] ? url.theme : "");
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3400);
  };

  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });

  const mut = <T,>(fn: (args: T) => Promise<unknown>, successMsg: string) => ({
    mutationFn: fn,
    onSuccess: () => { invalidate(); showToast(successMsg); setModal(null); },
    onError: (e: Error) => showToast(`Não foi possível salvar: ${e.message}`),
  });
  const saveChild = useMutation(mut((a: Parameters<typeof api.saveChild>[0]) => api.saveChild(a), "Perfil salvo."));
  const deleteChild = useMutation(mut((a: { id: number }) => api.deleteChild(a), "Criança excluída."));
  const saveVaccine = useMutation(mut((a: Parameters<typeof api.saveVaccineRecord>[0]) => api.saveVaccineRecord(a), "Vacina registrada."));
  const deleteVaccine = useMutation(mut((a: { childId: number; vaccineKey: string }) => api.deleteVaccineRecord(a), "Registro de vacina removido."));
  const saveGrowth = useMutation(mut((a: Parameters<typeof api.saveGrowth>[0]) => api.saveGrowth(a), "Medida registrada."));
  const deleteGrowth = useMutation(mut((a: { id: number }) => api.deleteGrowth(a), "Registro excluído."));
  const saveAppt = useMutation(mut((a: Parameters<typeof api.saveAppointment>[0]) => api.saveAppointment(a), "Compromisso salvo."));
  const deleteAppt = useMutation(mut((a: { id: number }) => api.deleteAppointment(a), "Compromisso excluído."));
  const toggleDoc = useMutation({
    mutationFn: (a: { childId: number; docKey: string; done: boolean }) => api.toggleDocument(a),
    onSuccess: invalidate,
    onError: (e: Error) => showToast(`Não foi possível salvar: ${e.message}`),
  });
  const saveSettings = useMutation({
    mutationFn: (a: Parameters<typeof api.saveSettings>[0]) => api.saveSettings(a),
    onSuccess: invalidate,
    onError: (e: Error) => showToast(`Não foi possível salvar: ${e.message}`),
  });
  const restore = useMutation(mut(() => api.restoreDemo({}), "Demonstração restaurada."));

  const data = state.data;
  const settings = data?.settings;
  const effectiveTheme = themeKey || (settings && THEMES[settings.theme] ? settings.theme : "verde");
  const theme = THEMES[effectiveTheme] ?? THEMES.verde!;
  const family = url.family || settings?.family || "";
  const city = url.city || settings?.city || "";

  useEffect(() => {
    if (data && data.children.length === 0) {
      api.seedDemo({}).then(invalidate).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.children.length]);

  const child = useMemo(() => {
    if (!data) return undefined;
    return data.children.find((c) => c.id === settings?.activeChildId) ?? data.children[0];
  }, [data, settings?.activeChildId]);

  const doses = useMemo<DoseView[]>(() => {
    if (!data || !child) return [];
    const today = todayStr();
    const records = new Map(data.vaccines.filter((v) => v.childId === child.id).map((v) => [v.vaccineKey, v]));
    let nextMarked = false;
    return CALENDAR.map((dose) => {
      const dueDate = addMonthsTo(child.birthDate, dose.months);
      const record = records.get(dose.key);
      let status: DoseStatus;
      if (record) status = "aplicada";
      else if (dueDate < today) status = "atrasada";
      else if (!nextMarked) { status = "proxima"; nextMarked = true; }
      else status = "pendente";
      return { dose, dueDate, status, record };
    });
  }, [data, child]);

  const today = todayStr();
  const applied = doses.filter((d) => d.status === "aplicada");
  const overdue = doses.filter((d) => d.status === "atrasada");
  const upcoming = doses.filter((d) => d.status === "proxima" || d.status === "pendente");
  const dueByNow = doses.filter((d) => d.dueDate <= today);
  const progress = dueByNow.length ? Math.round((applied.filter((d) => d.dueDate <= today).length / dueByNow.length) * 100) : 100;
  const growthOfChild = (data?.growth ?? []).filter((g) => g.childId === child?.id);
  const apptsOfChild = (data?.appointments ?? []).filter((a) => a.childId === child?.id);
  const nextAppts = apptsOfChild.filter((a) => a.status === "agendada" && a.date >= today);
  const docsState = new Map((data?.documents ?? []).filter((d) => d.childId === child?.id).map((d) => [d.docKey, d.done]));
  const pendingDocs = DOCUMENTS.filter((d) => !docsState.get(d.key));

  const reminders: Array<{ icon: string; text: string; tone: string }> = [];
  if (overdue.length) reminders.push({ icon: ICONS.alert, tone: "text-[var(--danger)] bg-[var(--danger-soft)]", text: `${overdue.length} ${overdue.length === 1 ? "vacina atrasada" : "vacinas atrasadas"}: ${overdue.slice(0, 3).map((d) => `${d.dose.name} (${d.dose.dose})`).join(", ")}${overdue.length > 3 ? "…" : ""}. Passe no posto de saúde para atualizar.` });
  const nextDose = upcoming[0];
  if (nextDose && diffDays(today, nextDose.dueDate) <= 45) {
    const inDays = diffDays(today, nextDose.dueDate);
    reminders.push({ icon: ICONS.clock, tone: "text-[var(--warn)] bg-[var(--warn-soft)]", text: `Próxima vacina: ${nextDose.dose.name} (${nextDose.dose.dose}) em ${displayDate(nextDose.dueDate)}${inDays === 0 ? " — é hoje" : inDays === 1 ? " — amanhã" : ` — daqui a ${inDays} dias`}.` });
  }
  const nextAppt = nextAppts[0];
  if (nextAppt && diffDays(today, nextAppt.date) <= 14) {
    reminders.push({ icon: ICONS.calendar, tone: "text-[var(--accent)] bg-[var(--accent-soft)]", text: `Compromisso próximo: ${nextAppt.reason} em ${displayDate(nextAppt.date)}${nextAppt.time ? ` às ${nextAppt.time}` : ""}${nextAppt.place ? ` — ${nextAppt.place}` : ""}.` });
  }
  if (pendingDocs.length) reminders.push({ icon: ICONS.doc, tone: "text-[var(--accent)] bg-[var(--accent-soft)]", text: `Documentos pendentes no checklist: ${pendingDocs.map((d) => d.label).join(", ")}.` });

  const summaryText = () => {
    if (!child) return "";
    const lastGrowth = growthOfChild[growthOfChild.length - 1];
    const lines = [
      `Resumo da caderneta — ${child.name.replace(" (demo)", "")}`,
      `Nascimento: ${displayDate(child.birthDate)} · Idade: ${ageLabel(child.birthDate)}`,
      child.bloodType ? `Tipo sanguíneo: ${child.bloodType}` : "",
      child.pediatrician ? `Pediatra: ${child.pediatrician.replace(" (demo)", "")}` : "",
      child.healthPost ? `Posto de saúde: ${child.healthPost.replace(" (demo)", "")}` : "",
      "",
      `Vacinas aplicadas (${applied.length} de ${doses.length} do calendário até 4 anos):`,
      ...(applied.length ? applied.map((d) => `• ${d.dose.name} — ${d.dose.dose}: ${displayDate(d.record!.appliedDate)}${d.record!.lot ? ` · lote ${d.record!.lot}` : ""}${d.record!.place ? ` · ${d.record!.place.replace(" (demo)", "")}` : ""}`) : ["• Nenhuma registrada ainda."]),
      "",
      overdue.length ? `Vacinas atrasadas (${overdue.length}):` : "Vacinas atrasadas: nenhuma.",
      ...overdue.map((d) => `• ${d.dose.name} — ${d.dose.dose} (prevista para ${displayDate(d.dueDate)})`),
      "",
      "Próximas vacinas:",
      ...(upcoming.length ? upcoming.slice(0, 3).map((d) => `• ${d.dose.name} — ${d.dose.dose}: ${displayDate(d.dueDate)}`) : ["• Calendário até 4 anos completo."]),
      "",
      lastGrowth
        ? `Últimas medidas (${displayDate(lastGrowth.date)}, ${ageLabel(child.birthDate, lastGrowth.date)}): ${[lastGrowth.weightKg != null ? `peso ${String(lastGrowth.weightKg).replace(".", ",")} kg` : "", lastGrowth.heightCm != null ? `altura ${String(lastGrowth.heightCm).replace(".", ",")} cm` : "", lastGrowth.headCm != null ? `perímetro cefálico ${String(lastGrowth.headCm).replace(".", ",")} cm` : ""].filter(Boolean).join(" · ")}`
        : "Medidas: nenhum registro ainda.",
      "",
      "Próximos compromissos:",
      ...(nextAppts.length ? nextAppts.slice(0, 3).map((a) => `• ${displayDate(a.date)}${a.time ? ` às ${a.time}` : ""} — ${a.reason}${a.place ? ` (${a.place.replace(" (demo)", "")})` : ""}`) : ["• Nenhum agendado."]),
      "",
      "Observação: resumo gerado por uma demonstração; confirme sempre na caderneta oficial e no posto de saúde.",
    ];
    return lines.filter((l) => l !== "").join("\n").replace(/\n{3,}/g, "\n\n");
  };

  const doCopy = async (text: string, msg: string) => {
    showToast((await copyText(text)) ? msg : "Não foi possível copiar automaticamente.");
  };

  const rootStyle = { "--accent": theme.accent, "--accent-soft": theme.soft } as CSSProperties;

  if (state.isPending) {
    return <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] text-[var(--dim)]" style={rootStyle}>Carregando a caderneta…</div>;
  }
  if (state.error || !data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[var(--bg)] px-6 text-center" style={rootStyle}>
        <p className="font-bold text-[var(--text)]">Não foi possível carregar os dados.</p>
        <button type="button" className={btnPrimary} onClick={() => state.refetch()}>Tentar de novo</button>
      </div>
    );
  }

  const childModal = modal?.kind === "child" ? modal : null;
  const navItems: Array<{ key: Tab; label: string; icon: string }> = [
    { key: "inicio", label: "Início", icon: ICONS.home },
    { key: "vacinas", label: "Vacinas", icon: ICONS.shield },
    { key: "crescimento", label: "Crescimento", icon: ICONS.chart },
    { key: "consultas", label: "Consultas", icon: ICONS.calendar },
    { key: "personalizar", label: "Personalizar", icon: ICONS.palette },
  ];

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]" style={rootStyle}>
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-4xl px-4 pb-32 pt-4 sm:px-6">
        {/* Cabeçalho afetivo + troca de criança */}
        <header className="mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xl font-black">
              {family ? `Olá, ${family}!` : "Olá!"} <span aria-hidden="true">👋</span>
            </p>
            <span className="rounded-full bg-[var(--warn-soft)] px-2.5 py-1 text-xs font-extrabold text-[var(--warn)]">DEMONSTRAÇÃO · dados fictícios</span>
          </div>
          <p className="mt-1 text-sm font-semibold text-[var(--dim)]">
            Caderneta de vacina do bebê{city ? ` · ${city}` : ""} — vacinas, crescimento e consultas em um só lugar.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Crianças cadastradas">
            {data.children.map((c) => (
              <button
                key={c.id} type="button" aria-pressed={child?.id === c.id}
                onClick={() => saveSettings.mutate({ activeChildId: c.id })}
                className={`min-h-11 rounded-full px-4 py-2 font-extrabold ${child?.id === c.id ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"}`}
              >
                {c.name}
              </button>
            ))}
            <button type="button" className={btnGhost} onClick={() => setModal({ kind: "child" })}>
              <Icon d={ICONS.plus} size={18} /> Nova criança
            </button>
          </div>
        </header>

        {!child ? (
          <section className="rounded-3xl bg-[var(--surface)] p-6 text-center shadow-sm">
            <p className="text-lg font-black">Nenhuma criança cadastrada ainda</p>
            <p className="mx-auto mt-2 max-w-sm text-sm font-semibold text-[var(--dim)]">
              Cadastre a primeira criança para montar a linha do tempo de vacinas a partir da data de nascimento.
            </p>
            <button type="button" className={`${btnPrimary} mt-4`} onClick={() => setModal({ kind: "child" })}>Cadastrar criança</button>
            <div className="mt-3">
              <button type="button" className={btnGhost} onClick={() => restore.mutate(undefined as never)}>Restaurar demo</button>
            </div>
          </section>
        ) : (
          <>
            {tab === "inicio" && (
              <HomeTab
                child={child} progress={progress} appliedCount={applied.length} totalDoses={doses.length}
                overdue={overdue} upcoming={upcoming.slice(0, 3)} nextAppts={nextAppts.slice(0, 3)}
                reminders={reminders} docsState={docsState}
                onEditChild={() => setModal({ kind: "child", child })}
                onGoVaccines={() => setTab("vacinas")}
                onGoAppts={() => setTab("consultas")}
                onRegister={(dv) => setModal({ kind: "vaccine", doseView: dv })}
                onToggleDoc={(docKey, done) => toggleDoc.mutate({ childId: child.id, docKey, done })}
                onCopySummary={() => doCopy(summaryText(), "Resumo copiado. É só colar no WhatsApp.")}
                onPrint={() => setPrintOpen(true)}
              />
            )}
            {tab === "vacinas" && (
              <VaccinesTab
                child={child} doses={doses} filter={vaccineFilter} setFilter={setVaccineFilter}
                progress={progress}
                onRegister={(dv) => setModal({ kind: "vaccine", doseView: dv })}
                onDelete={(dv) => setModal({
                  kind: "confirm", title: "Remover registro",
                  message: `Remover o registro de aplicação de ${dv.dose.name} (${dv.dose.dose})? A dose volta a ficar pendente.`,
                  actionLabel: "Remover",
                  run: () => deleteVaccine.mutate({ childId: child.id, vaccineKey: dv.dose.key }),
                })}
              />
            )}
            {tab === "crescimento" && (
              <GrowthTab
                child={child} records={growthOfChild} metric={metric} setMetric={setMetric}
                onAdd={() => setModal({ kind: "growth" })}
                onEdit={(r) => setModal({ kind: "growth", record: r })}
                onDelete={(r) => setModal({
                  kind: "confirm", title: "Excluir medida",
                  message: `Excluir o registro de ${displayDate(r.date)}?`,
                  actionLabel: "Excluir", run: () => deleteGrowth.mutate({ id: r.id }),
                })}
              />
            )}
            {tab === "consultas" && (
              <AppointmentsTab
                appointments={apptsOfChild} today={today}
                onAdd={() => setModal({ kind: "appointment" })}
                onEdit={(a) => setModal({ kind: "appointment", record: a })}
                onStatus={(a, status) => saveAppt.mutate({ id: a.id, childId: a.childId, date: a.date, time: a.time, place: a.place, reason: a.reason, kind: a.kind as "consulta", status })}
                onDelete={(a) => setModal({
                  kind: "confirm", title: "Excluir compromisso",
                  message: `Excluir "${a.reason}" de ${displayDate(a.date)}?`,
                  actionLabel: "Excluir", run: () => deleteAppt.mutate({ id: a.id }),
                })}
              />
            )}
            {tab === "personalizar" && (
              <PersonalizeTab
                key={`${settings?.family}|${settings?.city}|${settings?.baseUrl}`}
                initialFamily={family} initialCity={city} initialBase={settings?.baseUrl ?? ""}
                themeKey={effectiveTheme}
                onTheme={(k) => { setThemeKey(k); saveSettings.mutate({ theme: k }); showToast("Cor aplicada."); }}
                onSave={(familyV, cityV, baseUrl) => { saveSettings.mutate({ family: familyV, city: cityV, baseUrl }); showToast("Personalização salva."); }}
                onCopy={doCopy}
                onNextProspect={() => { setThemeKey("verde"); saveSettings.mutate({ family: "", city: "", theme: "verde" }); showToast("Personalização limpa. Link público base mantido."); }}
                onRestore={() => setModal({
                  kind: "confirm", title: "Restaurar demo",
                  message: "Isso apaga crianças, vacinas, medidas e consultas atuais e volta aos dados fictícios da demonstração. O link público base é mantido.",
                  actionLabel: "Restaurar demo", run: () => restore.mutate(undefined as never),
                })}
              />
            )}
          </>
        )}

        <footer className="mt-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm font-semibold text-[var(--dim)]">
          <p>
            <strong className="text-[var(--text)]">Aviso importante:</strong> esta é uma demonstração com dados fictícios.
            Confirme sempre as vacinas e datas na <strong className="text-[var(--text)]">caderneta oficial da criança</strong> e no
            posto de saúde. O calendário segue o{" "}
            <a className="font-extrabold text-[var(--accent)] underline" href="https://www.gov.br/saude/pt-br/vacinacao/calendario" target="_blank" rel="noreferrer">
              Calendário Nacional de Vacinação do Ministério da Saúde
            </a>{" "}
            (conferido em dezembro de 2026) e pode mudar. Nenhuma tela aqui faz recomendação médica individual.
          </p>
        </footer>
      </main>

      {/* Navegação inferior */}
      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] pb-safe">
        <div className="mx-auto grid max-w-4xl grid-cols-5">
          {navItems.map((item) => (
            <button
              key={item.key} type="button" aria-pressed={tab === item.key} aria-label={item.label}
              onClick={() => setTab(item.key)}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-extrabold leading-tight ${tab === item.key ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}
            >
              <Icon d={item.icon} size={23} />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-2xl bg-[var(--text)] px-4 py-3 text-center font-bold text-[var(--bg)] shadow-lg">
          {toast}
        </div>
      )}

      {childModal && (
        <ChildForm
          child={childModal.child}
          saving={saveChild.isPending}
          onClose={() => setModal(null)}
          onSave={(v) => saveChild.mutate(v)}
          onDelete={childModal.child ? () => {
            const target = childModal.child!;
            setModal({
              kind: "confirm", title: "Excluir criança",
              message: `Excluir ${target.name} e todos os registros dela? Essa ação não tem volta.`,
              actionLabel: "Excluir criança", run: () => deleteChild.mutate({ id: target.id }),
            });
          } : undefined}
        />
      )}
      {modal?.kind === "vaccine" && child && (
        <VaccineForm
          child={child} doseView={modal.doseView} saving={saveVaccine.isPending}
          onClose={() => setModal(null)}
          onSave={(v) => saveVaccine.mutate(v)}
        />
      )}
      {modal?.kind === "growth" && child && (
        <GrowthForm
          child={child} record={modal.record} saving={saveGrowth.isPending}
          onClose={() => setModal(null)}
          onSave={(v) => saveGrowth.mutate(v)}
        />
      )}
      {modal?.kind === "appointment" && child && (
        <AppointmentForm
          child={child} record={modal.record} saving={saveAppt.isPending}
          onClose={() => setModal(null)}
          onSave={(v) => saveAppt.mutate(v)}
        />
      )}
      {modal?.kind === "confirm" && (
        <Modal title={modal.title} onClose={() => setModal(null)}>
          <p className="font-semibold text-[var(--dim)]">{modal.message}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--danger)] px-5 py-2.5 font-extrabold text-white" onClick={modal.run}>
              {modal.actionLabel}
            </button>
            <button type="button" className={btnGhost} onClick={() => setModal(null)}>Cancelar</button>
          </div>
        </Modal>
      )}

      {printOpen && child && (
        <PrintSheet
          child={child} family={family} city={city} doses={doses} growth={growthOfChild}
          appointments={nextAppts} onClose={() => setPrintOpen(false)}
        />
      )}
    </div>
  );
}

/* ---------------- Início ---------------- */

function HomeTab(props: {
  child: Child; progress: number; appliedCount: number; totalDoses: number;
  overdue: DoseView[]; upcoming: DoseView[]; nextAppts: Appointment[];
  reminders: Array<{ icon: string; text: string; tone: string }>;
  docsState: Map<string, boolean>;
  onEditChild: () => void; onGoVaccines: () => void; onGoAppts: () => void;
  onRegister: (dv: DoseView) => void;
  onToggleDoc: (docKey: string, done: boolean) => void;
  onCopySummary: () => void; onPrint: () => void;
}) {
  const { child } = props;
  const next = props.upcoming[0];
  const circumference = 2 * Math.PI * 34;
  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative h-24 w-24 shrink-0" role="img" aria-label={`Progresso vacinal: ${props.progress}% das doses previstas até hoje`}>
            <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90">
              <circle cx="42" cy="42" r="34" fill="none" stroke="var(--surface-alt)" strokeWidth="10" />
              <circle cx="42" cy="42" r="34" fill="none" stroke="var(--accent)" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={circumference} strokeDashoffset={circumference * (1 - props.progress / 100)} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-black leading-none">{props.progress}%</span>
              <span className="text-[10px] font-extrabold uppercase text-[var(--dim)]">em dia</span>
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-black leading-tight">{child.name}</h1>
            <p className="font-bold text-[var(--dim)]">{ageLabel(child.birthDate)} · nasceu em {displayDate(child.birthDate)}</p>
            <p className="mt-1 text-sm font-semibold text-[var(--dim)]">
              {props.appliedCount} de {props.totalDoses} doses do calendário (até 4 anos) registradas.
            </p>
            <button type="button" className={`${btnSmall} mt-2`} onClick={props.onEditChild}>Editar perfil</button>
          </div>
        </div>
        {(child.pediatrician || child.healthPost || child.bloodType || child.sex) && (
          <dl className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            {child.sex && <div className="rounded-2xl bg-[var(--surface-alt)] px-3 py-2"><dt className="font-extrabold text-[var(--dim)]">Sexo</dt><dd className="font-bold">{child.sex}</dd></div>}
            {child.bloodType && <div className="rounded-2xl bg-[var(--surface-alt)] px-3 py-2"><dt className="font-extrabold text-[var(--dim)]">Tipo sanguíneo</dt><dd className="font-bold">{child.bloodType}</dd></div>}
            {child.pediatrician && <div className="rounded-2xl bg-[var(--surface-alt)] px-3 py-2"><dt className="font-extrabold text-[var(--dim)]">Pediatra</dt><dd className="font-bold">{child.pediatrician}</dd></div>}
            {child.healthPost && <div className="rounded-2xl bg-[var(--surface-alt)] px-3 py-2"><dt className="font-extrabold text-[var(--dim)]">Posto de saúde</dt><dd className="font-bold">{child.healthPost}</dd></div>}
          </dl>
        )}
        {props.overdue.length > 0 ? (
          <div className="mt-4 rounded-2xl bg-[var(--danger-soft)] p-4">
            <p className="flex items-center gap-2 font-black text-[var(--danger)]"><Icon d={ICONS.alert} size={20} /> {props.overdue.length} {props.overdue.length === 1 ? "vacina atrasada" : "vacinas atrasadas"}</p>
            <p className="mt-1 text-sm font-semibold">
              {props.overdue.map((d) => `${d.dose.name} (${d.dose.dose}, prevista ${displayDate(d.dueDate)})`).join("; ")}.
              Passe no posto de saúde com a caderneta oficial para atualizar.
            </p>
            <button type="button" className={`${btnPrimary} mt-3`} onClick={props.onGoVaccines}>Ver vacinas</button>
          </div>
        ) : next ? (
          <div className="mt-4 rounded-2xl bg-[var(--accent-soft)] p-4">
            <p className="text-sm font-extrabold uppercase tracking-wide text-[var(--accent)]">Próxima vacina</p>
            <p className="mt-1 text-lg font-black leading-snug">{next.dose.name} — {next.dose.dose}</p>
            <p className="text-sm font-semibold text-[var(--dim)]">
              Prevista para {displayDate(next.dueDate)} ({monthLabel(next.dose.months)}) · protege contra {next.dose.protects.toLowerCase()}.
            </p>
            <button type="button" className={`${btnPrimary} mt-3`} onClick={() => props.onRegister(next)}>Registrar aplicação</button>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-[var(--accent-soft)] p-4 font-bold">
            Calendário até os 4 anos completo por aqui. Continue confirmando na caderneta oficial.
          </div>
        )}
      </section>

      {props.reminders.length > 0 && (
        <section aria-label="Lembretes" className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
          <h2 className="text-lg font-black">Lembretes</h2>
          <ul className="mt-3 space-y-2">
            {props.reminders.map((r, i) => (
              <li key={i} className="flex items-start gap-3 rounded-2xl bg-[var(--bg)] p-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${r.tone}`}><Icon d={r.icon} size={19} /></span>
                <p className="text-sm font-semibold leading-snug">{r.text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-black">Próximas vacinas</h2>
            <button type="button" className={btnSmall} onClick={props.onGoVaccines}>Ver todas</button>
          </div>
          {props.upcoming.length ? (
            <ul className="mt-3 space-y-3">
              {props.upcoming.map((dv) => (
                <li key={dv.dose.key} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-extrabold leading-snug">{dv.dose.name}</p>
                    <p className="text-sm font-semibold text-[var(--dim)]">{dv.dose.dose} · {displayDate(dv.dueDate)}</p>
                  </div>
                  <StatusChip status={dv.status} />
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm font-semibold text-[var(--dim)]">Nenhuma dose futura no calendário até 4 anos.</p>}
        </section>

        <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-black">Próximos compromissos</h2>
            <button type="button" className={btnSmall} onClick={props.onGoAppts}>Agenda</button>
          </div>
          {props.nextAppts.length ? (
            <ul className="mt-3 space-y-3">
              {props.nextAppts.map((a) => (
                <li key={a.id}>
                  <p className="font-extrabold leading-snug">{a.reason}</p>
                  <p className="text-sm font-semibold text-[var(--dim)]">
                    {displayDate(a.date)}{a.time ? ` às ${a.time}` : ""}{a.place ? ` · ${a.place}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm font-semibold text-[var(--dim)]">Nenhuma consulta ou exame agendado. Toque em Agenda para adicionar.</p>}
        </section>
      </div>

      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <h2 className="text-lg font-black">Documentos da criança</h2>
        <p className="mt-1 text-sm font-semibold text-[var(--dim)]">Marque o que já está separado na pastinha. O que faltar vira lembrete aqui em cima.</p>
        <ul className="mt-3 space-y-1">
          {DOCUMENTS.map((doc) => {
            const done = props.docsState.get(doc.key) ?? false;
            return (
              <li key={doc.key}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 hover:bg-[var(--bg)]">
                  <input
                    type="checkbox" checked={done} aria-label={doc.label}
                    onChange={(e) => props.onToggleDoc(doc.key, e.target.checked)}
                    className="h-6 w-6 shrink-0 accent-[var(--accent)]"
                  />
                  <span className="min-w-0">
                    <span className={`block font-extrabold leading-snug ${done ? "text-[var(--dim)] line-through" : ""}`}>{doc.label}</span>
                    <span className="block text-sm font-semibold text-[var(--dim)]">{doc.hint}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <h2 className="text-lg font-black">Levar para a consulta</h2>
        <p className="mt-1 text-sm font-semibold text-[var(--dim)]">Resumo completo de vacinas, medidas e compromissos, pronto para colar no WhatsApp do pediatra — ou uma versão limpa para imprimir.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={props.onCopySummary}><Icon d={ICONS.copy} size={18} /> Copiar resumo p/ pediatra</button>
          <button type="button" className={btnGhost} onClick={props.onPrint}><Icon d={ICONS.printer} size={18} /> Versão para imprimir</button>
        </div>
      </section>
    </div>
  );
}

/* ---------------- Vacinas ---------------- */

function VaccinesTab(props: {
  child: Child; doses: DoseView[];
  filter: "todas" | "pendentes" | "atrasadas" | "aplicadas";
  setFilter: (f: "todas" | "pendentes" | "atrasadas" | "aplicadas") => void;
  progress: number;
  onRegister: (dv: DoseView) => void;
  onDelete: (dv: DoseView) => void;
}) {
  const counts = {
    todas: props.doses.length,
    pendentes: props.doses.filter((d) => d.status === "pendente" || d.status === "proxima").length,
    atrasadas: props.doses.filter((d) => d.status === "atrasada").length,
    aplicadas: props.doses.filter((d) => d.status === "aplicada").length,
  };
  const filtered = props.doses.filter((d) => {
    if (props.filter === "todas") return true;
    if (props.filter === "pendentes") return d.status === "pendente" || d.status === "proxima";
    if (props.filter === "atrasadas") return d.status === "atrasada";
    return d.status === "aplicada";
  });
  const groups = new Map<number, DoseView[]>();
  for (const dv of filtered) {
    const list = groups.get(dv.dose.months) ?? [];
    list.push(dv);
    groups.set(dv.dose.months, list);
  }
  const filters: Array<{ key: typeof props.filter; label: string }> = [
    { key: "todas", label: `Todas (${counts.todas})` },
    { key: "pendentes", label: `Pendentes (${counts.pendentes})` },
    { key: "atrasadas", label: `Atrasadas (${counts.atrasadas})` },
    { key: "aplicadas", label: `Aplicadas (${counts.aplicadas})` },
  ];
  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <h1 className="text-xl font-black">Vacinas de {props.child.name}</h1>
        <p className="mt-1 text-sm font-semibold text-[var(--dim)]">
          Linha do tempo do Calendário Nacional de Vacinação (0 a 4 anos), com datas previstas calculadas do nascimento
          ({displayDate(props.child.birthDate)}). {props.progress}% das doses previstas até hoje estão aplicadas.
        </p>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--surface-alt)]" role="progressbar" aria-valuenow={props.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso vacinal">
          <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${props.progress}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar vacinas">
          {filters.map((f) => (
            <button key={f.key} type="button" aria-pressed={props.filter === f.key} onClick={() => props.setFilter(f.key)}
              className={`min-h-11 rounded-full px-4 py-2 font-extrabold ${props.filter === f.key ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 && (
        <section className="rounded-3xl bg-[var(--surface)] p-6 text-center shadow-sm">
          <p className="font-black">Nada por aqui neste filtro</p>
          <p className="mt-1 text-sm font-semibold text-[var(--dim)]">
            {props.filter === "atrasadas" ? "Nenhuma vacina atrasada. Que alívio!" : "Nenhuma dose neste filtro ainda."}
          </p>
        </section>
      )}

      {[...groups.entries()].map(([months, list]) => (
        <section key={months} aria-label={`Vacinas: ${monthLabel(months)}`}>
          <h2 className="mb-2 px-1 text-base font-black text-[var(--dim)]">{monthLabel(months)}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {list.map((dv) => (
              <article key={dv.dose.key} className="rounded-3xl bg-[var(--surface)] p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-black leading-snug">{dv.dose.name}</h3>
                    <p className="text-sm font-bold text-[var(--dim)]">{dv.dose.dose}</p>
                  </div>
                  <StatusChip status={dv.status} />
                </div>
                <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Protege contra: {dv.dose.protects.toLowerCase()}.</p>
                {dv.dose.note && <p className="mt-1 text-sm font-semibold text-[var(--dim)]">{dv.dose.note}</p>}
                <p className="mt-2 text-sm font-bold">
                  {dv.status === "aplicada" && dv.record
                    ? <>Aplicada em {displayDate(dv.record.appliedDate)}{dv.record.place ? ` · ${dv.record.place}` : ""}</>
                    : <>Prevista para {displayDate(dv.dueDate)}{dv.status === "atrasada" ? ` · ${diffDays(dv.dueDate, todayStr())} dias de atraso` : ""}</>}
                </p>
                {dv.record && (dv.record.lot || dv.record.professional || dv.record.notes) && (
                  <p className="mt-1 text-sm font-semibold text-[var(--dim)]">
                    {[dv.record.lot ? `Lote ${dv.record.lot}` : "", dv.record.professional, dv.record.notes].filter(Boolean).join(" · ")}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={dv.status === "aplicada" ? btnGhost : btnPrimary} onClick={() => props.onRegister(dv)}>
                    {dv.status === "aplicada" ? "Editar registro" : "Registrar aplicação"}
                  </button>
                  {dv.status === "aplicada" && (
                    <button type="button" className={btnGhost} onClick={() => props.onDelete(dv)}>Excluir</button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
      <p className="px-1 text-sm font-semibold text-[var(--dim)]">
        Depois dos 4 anos o calendário continua (influenza anual até os 5 anos e novas doses aos 9 anos, como a HPV).
        Confirme o esquema completo na caderneta oficial e no posto de saúde.
      </p>
    </div>
  );
}

/* ---------------- Crescimento ---------------- */

const METRICS = {
  weightKg: { label: "Peso", unit: "kg" },
  heightCm: { label: "Altura", unit: "cm" },
  headCm: { label: "Perímetro cefálico", unit: "cm" },
} as const;

function GrowthTab(props: {
  child: Child; records: Growth[];
  metric: keyof typeof METRICS; setMetric: (m: keyof typeof METRICS) => void;
  onAdd: () => void; onEdit: (r: Growth) => void; onDelete: (r: Growth) => void;
}) {
  const points = props.records
    .map((r) => ({ date: r.date, value: r[props.metric] }))
    .filter((p): p is { date: string; value: number } => p.value != null);
  const meta = METRICS[props.metric];
  const W = 640, H = 240, PAD = 36;
  let chart: ReactNode = (
    <p className="py-8 text-center text-sm font-semibold text-[var(--dim)]">
      Registre pelo menos duas medidas de {meta.label.toLowerCase()} para ver o gráfico de evolução.
    </p>
  );
  if (points.length >= 2) {
    const values = points.map((p) => p.value);
    const min = Math.min(...values), max = Math.max(...values);
    const span = max - min || 1;
    const x = (i: number) => PAD + (i * (W - PAD * 2)) / (points.length - 1);
    const y = (v: number) => H - PAD - ((v - min) / span) * (H - PAD * 2);
    const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");
    chart = (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
        aria-label={`Gráfico de ${meta.label.toLowerCase()}: de ${String(points[0]!.value).replace(".", ",")} ${meta.unit} a ${String(points[points.length - 1]!.value).replace(".", ",")} ${meta.unit}`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" strokeWidth="2" />
        <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={p.date + i}>
            <circle cx={x(i)} cy={y(p.value)} r="7" fill="var(--surface)" stroke="var(--accent)" strokeWidth="4" />
            <text x={x(i)} y={y(p.value) - 14} textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--text)">
              {String(p.value).replace(".", ",")}
            </text>
            <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--dim)">
              {ageMonthsAt(props.child.birthDate, p.date)}m
            </text>
          </g>
        ))}
      </svg>
    );
  }
  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black">Crescimento de {props.child.name}</h1>
          <button type="button" className={btnPrimary} onClick={props.onAdd}><Icon d={ICONS.plus} size={18} /> Registrar medida</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Escolher medida do gráfico">
          {(Object.keys(METRICS) as Array<keyof typeof METRICS>).map((k) => (
            <button key={k} type="button" aria-pressed={props.metric === k} onClick={() => props.setMetric(k)}
              className={`min-h-11 rounded-full px-4 py-2 font-extrabold ${props.metric === k ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
              {METRICS[k].label} ({METRICS[k].unit})
            </button>
          ))}
        </div>
        <div className="mt-2">{chart}</div>
        <p className="text-sm font-semibold text-[var(--dim)]">
          Gráfico apenas de acompanhamento dos registros da família — sem diagnóstico nem classificação médica.
          Dúvidas sobre crescimento, converse com o pediatra.
        </p>
      </section>

      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <h2 className="text-lg font-black">Histórico de medidas</h2>
        {props.records.length === 0 ? (
          <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Nenhuma medida registrada ainda. Toque em “Registrar medida” para começar pelo peso e altura do nascimento.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {[...props.records].reverse().map((r) => (
              <li key={r.id} className="rounded-2xl bg-[var(--bg)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-black">{displayDate(r.date)} · {ageLabel(props.child.birthDate, r.date)}</p>
                    <p className="mt-1 text-sm font-bold text-[var(--dim)]">
                      {[
                        r.weightKg != null ? `Peso ${String(r.weightKg).replace(".", ",")} kg` : "",
                        r.heightCm != null ? `Altura ${String(r.heightCm).replace(".", ",")} cm` : "",
                        r.headCm != null ? `Perímetro cefálico ${String(r.headCm).replace(".", ",")} cm` : "",
                      ].filter(Boolean).join(" · ") || "Sem medidas"}
                    </p>
                    {r.notes && <p className="mt-1 text-sm font-semibold text-[var(--dim)]">{r.notes}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className={btnSmall} onClick={() => props.onEdit(r)}>Editar</button>
                    <button type="button" className={btnSmall} onClick={() => props.onDelete(r)}>Excluir</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------------- Consultas ---------------- */

const KIND_LABEL: Record<string, string> = { consulta: "Consulta", exame: "Exame", vacina: "Vacina", outro: "Outro" };
const STATUS_LABEL: Record<string, string> = { agendada: "Agendada", concluida: "Concluída", cancelada: "Cancelada" };

function AppointmentsTab(props: {
  appointments: Appointment[]; today: string;
  onAdd: () => void; onEdit: (a: Appointment) => void;
  onStatus: (a: Appointment, status: "agendada" | "concluida" | "cancelada") => void;
  onDelete: (a: Appointment) => void;
}) {
  const upcoming = props.appointments.filter((a) => a.status === "agendada" && a.date >= props.today);
  const past = props.appointments.filter((a) => !(a.status === "agendada" && a.date >= props.today)).reverse();
  const renderItem = (a: Appointment) => (
    <li key={a.id} className="rounded-2xl bg-[var(--bg)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-black leading-snug">{a.reason}</p>
          <p className="mt-1 text-sm font-bold text-[var(--dim)]">
            {KIND_LABEL[a.kind] ?? a.kind} · {displayDate(a.date)}{a.time ? ` às ${a.time}` : ""}{a.place ? ` · ${a.place}` : ""}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${a.status === "concluida" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : a.status === "cancelada" ? "bg-[var(--danger-soft)] text-[var(--danger)]" : "bg-[var(--warn-soft)] text-[var(--warn)]"}`}>
          {STATUS_LABEL[a.status] ?? a.status}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {a.status === "agendada" && (
          <>
            <button type="button" className={btnSmall} onClick={() => props.onStatus(a, "concluida")}>Concluir</button>
            <button type="button" className={btnSmall} onClick={() => props.onStatus(a, "cancelada")}>Cancelar</button>
          </>
        )}
        {a.status !== "agendada" && (
          <button type="button" className={btnSmall} onClick={() => props.onStatus(a, "agendada")}>Reabrir</button>
        )}
        <button type="button" className={btnSmall} onClick={() => props.onEdit(a)}>Editar</button>
        <button type="button" className={btnSmall} onClick={() => props.onDelete(a)}>Excluir</button>
      </div>
    </li>
  );
  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black">Consultas e exames</h1>
          <button type="button" className={btnPrimary} onClick={props.onAdd}><Icon d={ICONS.plus} size={18} /> Agendar</button>
        </div>
        <h2 className="mt-4 font-black text-[var(--dim)]">Próximos compromissos</h2>
        {upcoming.length ? <ul className="mt-2 space-y-3">{upcoming.map(renderItem)}</ul>
          : <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Nada agendado por enquanto. Toque em “Agendar” para marcar a próxima consulta ou exame.</p>}
      </section>
      {past.length > 0 && (
        <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
          <h2 className="font-black text-[var(--dim)]">Histórico</h2>
          <ul className="mt-2 space-y-3">{past.map(renderItem)}</ul>
        </section>
      )}
    </div>
  );
}

/* ---------------- Personalizar ---------------- */

function PersonalizeTab(props: {
  initialFamily: string; initialCity: string; initialBase: string;
  themeKey: string;
  onTheme: (k: string) => void;
  onSave: (family: string, city: string, baseUrl: string) => void;
  onCopy: (text: string, msg: string) => void;
  onNextProspect: () => void;
  onRestore: () => void;
}) {
  const [family, setFamily] = useState(props.initialFamily);
  const [city, setCity] = useState(props.initialCity);
  const [base, setBase] = useState(props.initialBase);
  const baseTrim = base.trim();
  const hasBase = /^https?:\/\/\S+$/.test(baseTrim);
  const params = new URLSearchParams();
  if (family.trim()) params.set("familia", family.trim());
  if (city.trim()) params.set("cidade", city.trim());
  params.set("cor", props.themeKey);
  const fullLink = hasBase ? `${baseTrim}${baseTrim.includes("?") ? "&" : "?"}${params.toString()}` : "";
  const greetingName = family.trim();
  const approachMsg = [
    `Olá${greetingName ? `, ${greetingName}` : ""}! Tudo bem?`,
    "",
    `Eu preparo uma caderneta de vacina digital para bebês${city.trim() ? ` aqui em ${city.trim()}` : ""}: ela mostra as próximas vacinas do calendário, avisa quando alguma está atrasada, guarda peso e altura e organiza as consultas — tudo no celular, sem precisar caçar a caderneta de papel.`,
    "",
    "Posso te mandar uma demonstração rapidinha, já com o nome da sua família, para você ver como funciona? É só me responder por aqui que eu envio. Sem compromisso!",
  ].join("\n");
  const demoMsg = [
    `Olá${greetingName ? `, ${greetingName}` : ""}! Como combinamos, aqui está a demonstração da caderneta de vacina digital${city.trim() ? `, preparada para vocês de ${city.trim()}` : ""}:`,
    "",
    fullLink,
    "",
    "É uma demonstração com dados fictícios: dá para trocar de criança, registrar vacinas, ver o crescimento e as próximas consultas. Toque nas abas de baixo para passear pelo app.",
    "",
    "Me conta o que achou? Se fizer sentido para a sua família, eu deixo tudo prontinho para vocês usarem.",
  ].join("\n");
  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <h1 className="text-xl font-black">Personalizar a demonstração</h1>
        <p className="mt-1 text-sm font-semibold text-[var(--dim)]">
          Deixe a demo com a cara da família antes de gravar ou prospectar. Os mesmos valores podem vir na URL
          (<code>?familia=Silva&amp;cidade=Montes+Claros&amp;cor=rosa</code>).
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="pers-family">Nome da família / responsável</label>
            <input {...FIELDS.saveSettings.family} id="pers-family" className={inputCls} value={family}
              placeholder="Ex.: Família Silva" onChange={(e) => setFamily(e.target.value)} />
          </div>
          <div>
            <label className={labelCls} htmlFor="pers-city">Cidade</label>
            <input {...FIELDS.saveSettings.city} id="pers-city" className={inputCls} value={city}
              placeholder="Ex.: Montes Claros" onChange={(e) => setCity(e.target.value)} />
          </div>
        </div>
        <p className={`${labelCls} mt-4`}>Cor do app (1 clique)</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Cor do app">
          {Object.entries(THEMES).map(([key, t]) => (
            <button key={key} type="button" aria-pressed={props.themeKey === key} aria-label={`Cor ${t.label}`}
              onClick={() => props.onTheme(key)}
              className={`flex min-h-11 items-center gap-2 rounded-full border-2 px-3 py-2 font-extrabold ${props.themeKey === key ? "border-[var(--text)]" : "border-[var(--border)]"}`}>
              <span className="h-6 w-6 rounded-full" style={{ background: t.accent }} aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>
        <button type="button" className={`${btnPrimary} mt-4`} onClick={() => props.onSave(family.trim(), city.trim(), baseTrim)}>
          Salvar personalização
        </button>
      </section>

      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <h2 className="text-lg font-black">Link público da demo</h2>
        <label className={`${labelCls} mt-3`} htmlFor="pers-base">Link público base (opcional)</label>
        <input {...FIELDS.saveSettings.baseUrl} id="pers-base" className={inputCls} value={base} inputMode="url"
          placeholder="Cole aqui o link público desta demo" onChange={(e) => setBase(e.target.value)} />
        <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
          {hasBase
            ? <>Link completo: <span className="break-all font-bold text-[var(--text)]">{fullLink}</span></>
            : "Sem o link público base, o botão de copiar link fica desativado — assim você nunca manda só a cauda de parâmetros para o prospect. Cole a base, salve a personalização e copie."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} disabled={!hasBase}
            onClick={() => props.onCopy(fullLink, "Link personalizado copiado.")}>
            <Icon d={ICONS.copy} size={18} /> Copiar link personalizado
          </button>
          <button type="button" className={btnGhost}
            onClick={() => { props.onSave(family.trim(), city.trim(), baseTrim); }}>
            Salvar link base
          </button>
        </div>
      </section>

      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <h2 className="text-lg font-black">Mensagens de prospecção</h2>
        <p className="mt-1 text-sm font-semibold text-[var(--dim)]">
          Primeiro a abordagem pedindo permissão (sem link). Depois, com o “pode mandar”, a mensagem com a demo.
        </p>
        <div className="mt-3 space-y-4">
          <div>
            <p className="font-extrabold">1 · Abordagem (pedindo permissão)</p>
            <pre className="mt-1 whitespace-pre-wrap rounded-2xl bg-[var(--bg)] p-3 font-sans text-sm font-semibold">{approachMsg}</pre>
            <button type="button" className={`${btnPrimary} mt-2`} onClick={() => props.onCopy(approachMsg, "Mensagem de abordagem copiada.")}>
              <Icon d={ICONS.copy} size={18} /> Copiar abordagem
            </button>
          </div>
          <div>
            <p className="font-extrabold">2 · Mensagem com a demo</p>
            {hasBase ? (
              <pre className="mt-1 whitespace-pre-wrap rounded-2xl bg-[var(--bg)] p-3 font-sans text-sm font-semibold">{demoMsg}</pre>
            ) : (
              <p className="mt-1 rounded-2xl bg-[var(--warn-soft)] p-3 text-sm font-bold text-[var(--warn)]">
                Preencha o link público base acima para liberar esta mensagem — ela só é copiada com o link completo.
              </p>
            )}
            <button type="button" className={`${btnPrimary} mt-2`} disabled={!hasBase}
              onClick={() => props.onCopy(demoMsg, "Mensagem com a demo copiada.")}>
              <Icon d={ICONS.copy} size={18} /> Copiar mensagem com a demo
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm">
        <h2 className="text-lg font-black">Próximo prospect e demo</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => { setFamily(""); setCity(""); props.onNextProspect(); }}>
            Próximo prospect (limpar personalização)
          </button>
          <button type="button" className={btnGhost} onClick={props.onRestore}>Restaurar demo</button>
        </div>
        <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
          “Próximo prospect” limpa família, cidade e cor, mantendo o link público base.
          “Restaurar demo” volta crianças e registros aos dados fictícios originais.
        </p>
      </section>
    </div>
  );
}

/* ---------------- Formulários ---------------- */

function ChildForm(props: {
  child?: Child; saving: boolean; onClose: () => void;
  onSave: (v: { id?: number; name: string; birthDate: string; sex: string; bloodType: string; pediatrician: string; healthPost: string }) => void;
  onDelete?: () => void;
}) {
  const c = props.child;
  const [name, setName] = useState(c?.name ?? "");
  const [birthDate, setBirthDate] = useState(c?.birthDate ?? "");
  const [sex, setSex] = useState(c?.sex ?? "");
  const [bloodType, setBloodType] = useState(c?.bloodType ?? "");
  const [pediatrician, setPediatrician] = useState(c?.pediatrician ?? "");
  const [healthPost, setHealthPost] = useState(c?.healthPost ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Informe o nome da criança.";
    if (!birthDate) errs.birthDate = "Informe a data de nascimento.";
    else if (birthDate > todayStr()) errs.birthDate = "A data de nascimento não pode ser no futuro.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    props.onSave({ id: c?.id, name: name.trim(), birthDate, sex, bloodType, pediatrician: pediatrician.trim(), healthPost: healthPost.trim() });
  };
  return (
    <Modal title={c ? "Editar perfil da criança" : "Nova criança"} onClose={props.onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label className={labelCls} htmlFor="child-name">Nome da criança *</label>
          <input {...FIELDS.saveChild.name} id="child-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Alice" />
          <FieldError msg={errors.name} />
        </div>
        <div>
          <label className={labelCls} htmlFor="child-birth">Data de nascimento *</label>
          <input id="child-birth" aria-label="Data de nascimento" type="date" className={inputCls} value={birthDate} max={todayStr()} onChange={(e) => setBirthDate(e.target.value)} />
          <FieldError msg={errors.birthDate} />
          {birthDate && !errors.birthDate && <p className="mt-1 text-sm font-bold text-[var(--dim)]">Idade hoje: {ageLabel(birthDate)}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="child-sex">Sexo (opcional)</label>
            <select id="child-sex" className={inputCls} value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="">Não informar</option>
              <option value="Feminino">Feminino</option>
              <option value="Masculino">Masculino</option>
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="child-blood">Tipo sanguíneo (opcional)</label>
            <select id="child-blood" className={inputCls} value={bloodType} onChange={(e) => setBloodType(e.target.value)}>
              <option value="">Não sei</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="child-ped">Pediatra</label>
          <input {...FIELDS.saveChild.pediatrician} id="child-ped" className={inputCls} value={pediatrician} onChange={(e) => setPediatrician(e.target.value)} placeholder="Ex.: Dra. Camila Prado" />
        </div>
        <div>
          <label className={labelCls} htmlFor="child-post">Posto de saúde</label>
          <input {...FIELDS.saveChild.healthPost} id="child-post" className={inputCls} value={healthPost} onChange={(e) => setHealthPost(e.target.value)} placeholder="Ex.: UBS Jardim das Flores" />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="submit" className={btnPrimary} disabled={props.saving}>{props.saving ? "Salvando…" : "Salvar perfil"}</button>
          <button type="button" className={btnGhost} onClick={props.onClose}>Cancelar</button>
          {props.onDelete && <button type="button" className={btnGhost} onClick={props.onDelete}>Excluir criança</button>}
        </div>
      </form>
    </Modal>
  );
}

function VaccineForm(props: {
  child: Child; doseView: DoseView; saving: boolean; onClose: () => void;
  onSave: (v: { childId: number; vaccineKey: string; appliedDate: string; place: string; lot: string; professional: string; notes: string }) => void;
}) {
  const { doseView } = props;
  const r = doseView.record;
  const [appliedDate, setAppliedDate] = useState(r?.appliedDate ?? todayStr());
  const [place, setPlace] = useState(r?.place ?? props.child.healthPost ?? "");
  const [lot, setLot] = useState(r?.lot ?? "");
  const [professional, setProfessional] = useState(r?.professional ?? "");
  const [notes, setNotes] = useState(r?.notes ?? "");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!appliedDate) { setError("Informe a data da aplicação."); return; }
    if (appliedDate > todayStr()) { setError("A data da aplicação não pode ser no futuro."); return; }
    if (appliedDate < props.child.birthDate) { setError("A data não pode ser antes do nascimento."); return; }
    props.onSave({
      childId: props.child.id, vaccineKey: doseView.dose.key, appliedDate,
      place: place.trim(), lot: lot.trim(), professional: professional.trim(), notes: notes.trim(),
    });
  };
  return (
    <Modal title={`${r ? "Editar" : "Registrar"}: ${doseView.dose.name}`} onClose={props.onClose}>
      <p className="mb-4 text-sm font-semibold text-[var(--dim)]">
        {doseView.dose.dose} · {monthLabel(doseView.dose.months)} · prevista para {displayDate(doseView.dueDate)}.
        Copie os dados da caderneta oficial.
      </p>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label className={labelCls} htmlFor="vac-date">Data da aplicação *</label>
          <input id="vac-date" aria-label="Data da aplicação" type="date" className={inputCls} value={appliedDate} max={todayStr()} min={props.child.birthDate} onChange={(e) => setAppliedDate(e.target.value)} />
          <FieldError msg={error} />
        </div>
        <div>
          <label className={labelCls} htmlFor="vac-place">Local</label>
          <input {...FIELDS.saveVaccineRecord.place} id="vac-place" className={inputCls} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Ex.: UBS Jardim das Flores" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="vac-lot">Lote</label>
            <input {...FIELDS.saveVaccineRecord.lot} id="vac-lot" className={inputCls} value={lot} onChange={(e) => setLot(e.target.value)} placeholder="Como está na caderneta" />
          </div>
          <div>
            <label className={labelCls} htmlFor="vac-prof">Profissional</label>
            <input {...FIELDS.saveVaccineRecord.professional} id="vac-prof" className={inputCls} value={professional} onChange={(e) => setProfessional(e.target.value)} placeholder="Quem aplicou" />
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="vac-notes">Observações / reação</label>
          <textarea {...FIELDS.saveVaccineRecord.notes} id="vac-notes" className={inputCls} value={notes} rows={3}
            onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: febre baixa no dia seguinte, passou sozinha." />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="submit" className={btnPrimary} disabled={props.saving}>{props.saving ? "Salvando…" : "Salvar registro"}</button>
          <button type="button" className={btnGhost} onClick={props.onClose}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}

function parseNum(v: string): number | null {
  const n = Number(v.replace(",", "."));
  return v.trim() && Number.isFinite(n) && n > 0 ? n : null;
}

function GrowthForm(props: {
  child: Child; record?: Growth; saving: boolean; onClose: () => void;
  onSave: (v: { id?: number; childId: number; date: string; weightKg: number | null; heightCm: number | null; headCm: number | null; notes: string }) => void;
}) {
  const r = props.record;
  const [date, setDate] = useState(r?.date ?? todayStr());
  const [weight, setWeight] = useState(r?.weightKg != null ? String(r.weightKg).replace(".", ",") : "");
  const [height, setHeight] = useState(r?.heightCm != null ? String(r.heightCm).replace(".", ",") : "");
  const [head, setHead] = useState(r?.headCm != null ? String(r.headCm).replace(".", ",") : "");
  const [notes, setNotes] = useState(r?.notes ?? "");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!date) { setError("Informe a data da medida."); return; }
    if (date > todayStr()) { setError("A data não pode ser no futuro."); return; }
    if (date < props.child.birthDate) { setError("A data não pode ser antes do nascimento."); return; }
    const weightKg = parseNum(weight), heightCm = parseNum(height), headCm = parseNum(head);
    if (weightKg == null && heightCm == null && headCm == null) {
      setError("Informe pelo menos uma medida (peso, altura ou perímetro cefálico).");
      return;
    }
    props.onSave({ id: r?.id, childId: props.child.id, date, weightKg, heightCm, headCm, notes: notes.trim() });
  };
  return (
    <Modal title={r ? "Editar medida" : "Registrar medida"} onClose={props.onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label className={labelCls} htmlFor="growth-date">Data *</label>
          <input id="growth-date" aria-label="Data da medida" type="date" className={inputCls} value={date} max={todayStr()} min={props.child.birthDate} onChange={(e) => setDate(e.target.value)} />
          {date && date >= props.child.birthDate && date <= todayStr() && (
            <p className="mt-1 text-sm font-bold text-[var(--dim)]">Idade nessa data: {ageLabel(props.child.birthDate, date)}</p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={labelCls} htmlFor="growth-weight">Peso (kg)</label>
            <input id="growth-weight" className={inputCls} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Ex.: 7,5" />
          </div>
          <div>
            <label className={labelCls} htmlFor="growth-height">Altura (cm)</label>
            <input id="growth-height" className={inputCls} inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="Ex.: 66,4" />
          </div>
          <div>
            <label className={labelCls} htmlFor="growth-head">Perímetro cefálico (cm)</label>
            <input id="growth-head" className={inputCls} inputMode="decimal" value={head} onChange={(e) => setHead(e.target.value)} placeholder="Ex.: 42,3" />
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="growth-notes">Observações</label>
          <input {...FIELDS.saveGrowth.notes} id="growth-notes" className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: consulta de rotina" />
        </div>
        <FieldError msg={error} />
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="submit" className={btnPrimary} disabled={props.saving}>{props.saving ? "Salvando…" : "Salvar medida"}</button>
          <button type="button" className={btnGhost} onClick={props.onClose}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}

function AppointmentForm(props: {
  child: Child; record?: Appointment; saving: boolean; onClose: () => void;
  onSave: (v: { id?: number; childId: number; date: string; time: string; place: string; reason: string; kind: "consulta" | "exame" | "vacina" | "outro"; status: "agendada" | "concluida" | "cancelada" }) => void;
}) {
  const r = props.record;
  const [date, setDate] = useState(r?.date ?? todayStr());
  const [time, setTime] = useState(r?.time ?? "");
  const [place, setPlace] = useState(r?.place ?? "");
  const [reason, setReason] = useState(r?.reason ?? "");
  const [kind, setKind] = useState<"consulta" | "exame" | "vacina" | "outro">((r?.kind as "consulta") ?? "consulta");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!reason.trim()) errs.reason = "Informe o motivo (ex.: consulta de rotina).";
    if (!date) errs.date = "Informe a data.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    props.onSave({
      id: r?.id, childId: props.child.id, date, time, place: place.trim(),
      reason: reason.trim(), kind, status: (r?.status as "agendada") ?? "agendada",
    });
  };
  return (
    <Modal title={r ? "Editar compromisso" : "Agendar consulta ou exame"} onClose={props.onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label className={labelCls} htmlFor="appt-reason">Motivo *</label>
          <input {...FIELDS.saveAppointment.reason} id="appt-reason" className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: consulta de rotina com a pediatra" />
          <FieldError msg={errors.reason} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="appt-date">Data *</label>
            <input id="appt-date" aria-label="Data do compromisso" type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
            <FieldError msg={errors.date} />
          </div>
          <div>
            <label className={labelCls} htmlFor="appt-time">Hora</label>
            <input id="appt-time" aria-label="Hora do compromisso" type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="appt-kind">Tipo</label>
            <select id="appt-kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
              <option value="consulta">Consulta</option>
              <option value="exame">Exame</option>
              <option value="vacina">Vacina</option>
              <option value="outro">Outro</option>
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="appt-place">Local</label>
            <input {...FIELDS.saveAppointment.place} id="appt-place" className={inputCls} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Ex.: Clínica Vida Kids" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="submit" className={btnPrimary} disabled={props.saving}>{props.saving ? "Salvando…" : "Salvar compromisso"}</button>
          <button type="button" className={btnGhost} onClick={props.onClose}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- Imprimir ---------------- */

function PrintSheet(props: {
  child: Child; family: string; city: string; doses: DoseView[];
  growth: Growth[]; appointments: Appointment[]; onClose: () => void;
}) {
  const { child } = props;
  return (
    <div className="print-sheet fixed inset-0 z-40 overflow-y-auto bg-[var(--bg)] p-4 pb-safe sm:p-8" role="dialog" aria-modal="true" aria-label="Versão para imprimir da caderneta">
      <div className="mx-auto max-w-3xl rounded-3xl bg-[var(--surface)] p-6 shadow-sm">
        <div className="no-print mb-5 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={() => window.print()}>
            <Icon d={ICONS.printer} size={18} /> Imprimir / salvar PDF
          </button>
          <button type="button" className={btnGhost} onClick={props.onClose}>Voltar</button>
          <p className="w-full text-sm font-semibold text-[var(--dim)]">
            Se o botão não abrir a impressão dentro do app, use o menu do navegador ou do aparelho para imprimir esta tela.
          </p>
        </div>
        <h1 className="text-2xl font-black">Caderneta de vacina — {child.name}</h1>
        <p className="mt-1 font-semibold text-[var(--dim)]">
          Nascimento: {displayDate(child.birthDate)} · Idade: {ageLabel(child.birthDate)}
          {child.bloodType ? ` · Tipo sanguíneo: ${child.bloodType}` : ""}
          {props.family ? ` · ${props.family}` : ""}{props.city ? ` · ${props.city}` : ""}
        </p>
        <p className="font-semibold text-[var(--dim)]">
          {child.pediatrician ? `Pediatra: ${child.pediatrician}. ` : ""}
          {child.healthPost ? `Posto de saúde: ${child.healthPost}.` : ""}
        </p>

        <h2 className="mt-6 text-lg font-black">Vacinas (Calendário Nacional, 0 a 4 anos)</h2>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[var(--border)]">
                <th className="py-2 pr-2">Idade</th><th className="py-2 pr-2">Vacina</th>
                <th className="py-2 pr-2">Dose</th><th className="py-2 pr-2">Prevista</th>
                <th className="py-2 pr-2">Aplicada</th><th className="py-2">Local / lote</th>
              </tr>
            </thead>
            <tbody>
              {props.doses.map((dv) => (
                <tr key={dv.dose.key} className="border-b border-[var(--border)]">
                  <td className="py-1.5 pr-2 font-semibold">{monthLabel(dv.dose.months)}</td>
                  <td className="py-1.5 pr-2 font-bold">{dv.dose.name}</td>
                  <td className="py-1.5 pr-2">{dv.dose.dose}</td>
                  <td className="py-1.5 pr-2">{displayDate(dv.dueDate)}</td>
                  <td className="py-1.5 pr-2 font-bold">{dv.record ? displayDate(dv.record.appliedDate) : dv.status === "atrasada" ? "Atrasada" : "—"}</td>
                  <td className="py-1.5">{dv.record ? [dv.record.place, dv.record.lot ? `lote ${dv.record.lot}` : ""].filter(Boolean).join(" · ") : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mt-6 text-lg font-black">Crescimento</h2>
        {props.growth.length ? (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[var(--border)]">
                  <th className="py-2 pr-2">Data</th><th className="py-2 pr-2">Idade</th>
                  <th className="py-2 pr-2">Peso (kg)</th><th className="py-2 pr-2">Altura (cm)</th>
                  <th className="py-2">Perímetro cefálico (cm)</th>
                </tr>
              </thead>
              <tbody>
                {props.growth.map((g) => (
                  <tr key={g.id} className="border-b border-[var(--border)]">
                    <td className="py-1.5 pr-2 font-semibold">{displayDate(g.date)}</td>
                    <td className="py-1.5 pr-2">{ageLabel(child.birthDate, g.date)}</td>
                    <td className="py-1.5 pr-2">{g.weightKg != null ? String(g.weightKg).replace(".", ",") : "—"}</td>
                    <td className="py-1.5 pr-2">{g.heightCm != null ? String(g.heightCm).replace(".", ",") : "—"}</td>
                    <td className="py-1.5">{g.headCm != null ? String(g.headCm).replace(".", ",") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Nenhuma medida registrada.</p>}

        <h2 className="mt-6 text-lg font-black">Próximos compromissos</h2>
        {props.appointments.length ? (
          <ul className="mt-2 space-y-1 text-sm font-semibold">
            {props.appointments.map((a) => (
              <li key={a.id}>{displayDate(a.date)}{a.time ? ` às ${a.time}` : ""} — {a.reason}{a.place ? ` (${a.place})` : ""}</li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Nenhum compromisso agendado.</p>}

        <p className="mt-6 border-t border-[var(--border)] pt-3 text-sm font-semibold text-[var(--dim)]">
          Demonstração com dados fictícios. Este resumo não substitui a caderneta oficial da criança:
          confirme sempre vacinas e datas na caderneta oficial e no posto de saúde.
          Calendário: Ministério da Saúde (gov.br/saude/pt-br/vacinacao/calendario), conferido em dezembro de 2026.
        </p>
      </div>
    </div>
  );
}
