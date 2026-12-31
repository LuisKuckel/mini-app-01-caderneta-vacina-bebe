// Calendário Nacional de Vacinação da criança (0 a 4 anos), conforme a página
// oficial do Ministério da Saúde conferida em dez/2026:
// https://www.gov.br/saude/pt-br/vacinacao/calendario
export interface VaccineDose {
  key: string;
  months: number;
  name: string;
  dose: string;
  protects: string;
  note?: string;
}

export const CALENDAR: VaccineDose[] = [
  { key: "bcg", months: 0, name: "BCG", dose: "Dose única", protects: "Formas graves da tuberculose" },
  { key: "hepb-nascer", months: 0, name: "Hepatite B", dose: "Dose ao nascer", protects: "Hepatite B e hepatite D" },
  { key: "penta-1", months: 2, name: "Pentavalente (DTP+Hib+HB)", dose: "1ª dose", protects: "Difteria, tétano, coqueluche, Hib e hepatite B" },
  { key: "vip-1", months: 2, name: "VIP — Poliomielite inativada", dose: "1ª dose", protects: "Poliomielite (paralisia infantil)" },
  { key: "rota-1", months: 2, name: "Rotavírus humano", dose: "1ª dose", protects: "Gastrenterite viral (diarreia e vômitos)", note: "Janela: de 1 mês e 15 dias até 11 meses e 29 dias." },
  { key: "pneumo-1", months: 2, name: "Pneumocócica 20-valente", dose: "1ª dose", protects: "Doenças pneumocócicas invasivas" },
  { key: "menc-1", months: 3, name: "Meningocócica C", dose: "1ª dose", protects: "Doença meningocócica do sorogrupo C" },
  { key: "penta-2", months: 4, name: "Pentavalente (DTP+Hib+HB)", dose: "2ª dose", protects: "Difteria, tétano, coqueluche, Hib e hepatite B" },
  { key: "vip-2", months: 4, name: "VIP — Poliomielite inativada", dose: "2ª dose", protects: "Poliomielite (paralisia infantil)" },
  { key: "rota-2", months: 4, name: "Rotavírus humano", dose: "2ª dose", protects: "Gastrenterite viral (diarreia e vômitos)", note: "Janela: de 3 meses e 15 dias até 23 meses e 29 dias." },
  { key: "pneumo-2", months: 4, name: "Pneumocócica 10-valente", dose: "2ª dose", protects: "Doenças pneumocócicas invasivas", note: "Durante a transição para a 20-valente, a 2ª dose pode ser a 10-valente." },
  { key: "menc-2", months: 5, name: "Meningocócica C", dose: "2ª dose", protects: "Doença meningocócica do sorogrupo C" },
  { key: "penta-3", months: 6, name: "Pentavalente (DTP+Hib+HB)", dose: "3ª dose", protects: "Difteria, tétano, coqueluche, Hib e hepatite B" },
  { key: "vip-3", months: 6, name: "VIP — Poliomielite inativada", dose: "3ª dose", protects: "Poliomielite (paralisia infantil)" },
  { key: "influenza-1", months: 6, name: "Influenza trivalente (gripe)", dose: "1ª dose", protects: "Influenza (gripe)", note: "Anual dos 6 meses aos 5 anos, 11 meses e 29 dias." },
  { key: "covid-1", months: 6, name: "Covid-19", dose: "1ª dose", protects: "Formas graves de covid-19" },
  { key: "influenza-2", months: 7, name: "Influenza trivalente (gripe)", dose: "2ª dose (1º ano)", protects: "Influenza (gripe)", note: "Só no primeiro ano de vacinação, 30 dias após a 1ª dose." },
  { key: "covid-2", months: 7, name: "Covid-19", dose: "2ª dose", protects: "Formas graves de covid-19" },
  { key: "febre-amarela-1", months: 9, name: "Febre amarela", dose: "1ª dose", protects: "Febre amarela" },
  { key: "covid-3", months: 9, name: "Covid-19", dose: "3ª dose", protects: "Formas graves de covid-19" },
  { key: "pneumo-reforco", months: 12, name: "Pneumocócica 20-valente", dose: "Reforço", protects: "Doenças pneumocócicas invasivas" },
  { key: "menacwy", months: 12, name: "Meningocócica ACWY", dose: "1 dose", protects: "Doença meningocócica dos sorogrupos A, C, W e Y" },
  { key: "scr-1", months: 12, name: "Tríplice viral (SCR)", dose: "1ª dose", protects: "Sarampo, caxumba e rubéola" },
  { key: "dtp-reforco-1", months: 15, name: "DTP (tríplice bacteriana)", dose: "1º reforço", protects: "Difteria, tétano e coqueluche" },
  { key: "vip-reforco-1", months: 15, name: "VIP — Poliomielite inativada", dose: "1º reforço", protects: "Poliomielite (paralisia infantil)" },
  { key: "scr-2", months: 15, name: "Tríplice viral (SCR)", dose: "2ª dose", protects: "Sarampo, caxumba e rubéola" },
  { key: "varicela-1", months: 15, name: "Varicela", dose: "1ª dose", protects: "Varicela (catapora)", note: "Sem a monovalente, pode ser usada a tetraviral." },
  { key: "hepa", months: 15, name: "Hepatite A", dose: "1 dose", protects: "Hepatite A" },
  { key: "dtp-reforco-2", months: 48, name: "DTP (tríplice bacteriana)", dose: "2º reforço", protects: "Difteria, tétano e coqueluche" },
  { key: "vip-reforco-2", months: 48, name: "VIP — Poliomielite inativada", dose: "2º reforço", protects: "Poliomielite (paralisia infantil)" },
  { key: "varicela-2", months: 48, name: "Varicela", dose: "2ª dose", protects: "Varicela (catapora)" },
  { key: "febre-amarela-reforco", months: 48, name: "Febre amarela", dose: "Reforço", protects: "Febre amarela" },
];

export const DOCUMENTS: Array<{ key: string; label: string; hint: string }> = [
  { key: "certidao", label: "Certidão de nascimento", hint: "Original ou cópia autenticada" },
  { key: "cpf", label: "CPF da criança", hint: "Número ou cartão" },
  { key: "cartao-sus", label: "Cartão Nacional de Saúde (SUS)", hint: "Usado no posto de saúde" },
  { key: "caderneta", label: "Caderneta da Criança oficial", hint: "Levar em toda vacina e consulta" },
  { key: "plano-saude", label: "Carteirinha do plano de saúde", hint: "Se tiver plano" },
  { key: "rg", label: "RG da criança", hint: "Quando já tiver emitido" },
];

// ---- datas civis (AAAA-MM-DD), sem fuso ----
export function parseDate(s: string): Date {
  const [y = 1970, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function fmtDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function todayStr(): string {
  return fmtDate(new Date());
}
export function addMonthsTo(dateStr: string, months: number): string {
  const d = parseDate(dateStr);
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), lastDay));
  return fmtDate(target);
}
export function diffDays(fromStr: string, toStr: string): number {
  return Math.round((parseDate(toStr).getTime() - parseDate(fromStr).getTime()) / 86400000);
}
export function displayDate(s: string): string {
  if (!s) return "—";
  const [y = "", m = "", d = ""] = s.split("-");
  return `${d}/${m}/${y}`;
}
export function ageLabel(birthDate: string, atStr: string = todayStr()): string {
  const birth = parseDate(birthDate);
  const at = parseDate(atStr);
  let months = (at.getFullYear() - birth.getFullYear()) * 12 + (at.getMonth() - birth.getMonth());
  if (at.getDate() < birth.getDate()) months -= 1;
  if (months < 0) return "ainda não nasceu";
  const anchor = parseDate(addMonthsTo(birthDate, months));
  const days = Math.round((at.getTime() - anchor.getTime()) / 86400000);
  if (months < 1) return days === 1 ? "1 dia" : `${days} dias`;
  if (months < 24) {
    const m = months === 1 ? "1 mês" : `${months} meses`;
    return days > 0 ? `${m} e ${days} ${days === 1 ? "dia" : "dias"}` : m;
  }
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const y = years === 1 ? "1 ano" : `${years} anos`;
  return rest > 0 ? `${y} e ${rest} ${rest === 1 ? "mês" : "meses"}` : y;
}
export function ageMonthsAt(birthDate: string, atStr: string): number {
  const birth = parseDate(birthDate);
  const at = parseDate(atStr);
  let months = (at.getFullYear() - birth.getFullYear()) * 12 + (at.getMonth() - birth.getMonth());
  if (at.getDate() < birth.getDate()) months -= 1;
  return Math.max(0, months);
}
export function monthLabel(months: number): string {
  if (months === 0) return "Ao nascer";
  if (months === 12) return "12 meses (1 ano)";
  if (months === 48) return "4 anos";
  return `${months} meses`;
}
