import { demoDate, demoNow, type CRMData } from "../crm";

export type Company = CRMData["accounts"][number];
export type Contact = CRMData["contacts"][number];
export type Deal = CRMData["deals"][number];
export type Task = CRMData["tasks"][number];

export const dayMs = 86_400_000;
export const today = new Date(2026, 11, 3).getTime();
export const now = demoDate;
export const states = [
  { id: "lead", name: "New lead", odds: 0.1 },
  { id: "qualified", name: "Qualified", odds: 0.25 },
  { id: "survey", name: "Site survey", odds: 0.4 },
  { id: "proposal", name: "Proposal", odds: 0.6 },
  { id: "negotiation", name: "Negotiation", odds: 0.8 },
  { id: "won", name: "Won", odds: 1 },
  { id: "lost", name: "Lost", odds: 0 },
];
export const openStates = states.slice(0, 5);
export const products: Record<string, { name: string; tone: string; icon: string; hue: string }> = {
  rooftop: { name: "Rooftop array", tone: "blue", icon: "solar", hue: "blue" },
  battery: { name: "Battery storage", tone: "teal", icon: "battery", hue: "teal" },
  carport: { name: "Carport canopy", tone: "ink", icon: "car", hue: "violet" },
  ev: { name: "EV charging", tone: "lemon", icon: "ev", hue: "lemon" },
  service: { name: "Service plan", tone: "plain", icon: "shield", hue: "green" },
  audit: { name: "Energy audit", tone: "plain", icon: "gauge", hue: "orange" },
};
export const sources: Record<string, { name: string; icon: string }> = {
  web: { name: "Website form", icon: "globe" },
  referral: { name: "Referral", icon: "users" },
  event: { name: "Trade show", icon: "ticket" },
  linkedin: { name: "LinkedIn", icon: "link" },
  partner: { name: "Partner", icon: "briefcase" },
  cold: { name: "Outbound call", icon: "phone" },
};
export const taskKinds: Record<string, { name: string; icon: string; color: string }> = {
  meeting: { name: "Meeting", icon: "users", color: "blue" },
  visit: { name: "Site visit", icon: "map", color: "lemon" },
  call: { name: "Call", icon: "phone", color: "sand" },
  email: { name: "Follow-up email", icon: "mail", color: "teal" },
  todo: { name: "To-do", icon: "check", color: "plain" },
};

const amountFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const compactFormat = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 3 });
export const cash = (value: number) => "$" + amountFormat.format(value);
export function compact(value: number) {
  if (Math.abs(value) >= 1_000_000) return "$" + Math.round(value / 100_000) / 10 + "M";
  if (Math.abs(value) >= 1_000) {
    const thousands = value / 1000;
    return "$" + (thousands < 10 ? Math.round(thousands * 10) / 10 : Math.round(thousands)) + "k";
  }
  return "$" + compactFormat.format(value);
}
export const fullName = (person: Pick<Contact, "first" | "last">) =>
  [person.first, person.last].filter(Boolean).join(" ");
export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const stageOf = (id: string) => states.find((s) => s.id === id) ?? states[0];
export const productOf = (id: string) => products[id] ?? products.rooftop;
export const isOpen = (d: Deal) => d.stage !== "won" && d.stage !== "lost";
export const sum = (deals: Deal[]) => deals.reduce((value, d) => value + d.value, 0);
export const weighted = (d: Deal) => Math.round(d.value * stageOf(d.stage).odds);
export const companyName = (data: CRMData, id: string) =>
  data.accounts.find((a) => a.id === id)?.name ?? "—";
export const shortDate = (time: number, year = false) =>
  new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(year ? { year: "numeric" as const } : {}),
  });
export const clock = (time: number) =>
  new Date(time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export function lastTouch(time: number) {
  const days = Math.round((today - new Date(time).setHours(0, 0, 0, 0)) / dayMs);
  if (days === 0)
    return now - time < 3_600_000 ? "Just now" : Math.floor((now - time) / 3_600_000) + " h ago";
  if (days === 1) return "Yesterday, " + clock(time);
  if (days > 1 && days < 7) return days + " days ago";
  return shortDate(time);
}
export function health(data: CRMData, id: string) {
  const latest = Math.max(0, ...data.contacts.filter((c) => c.account === id).map((c) => c.seen));
  const outstanding = data.deals.filter((d) => d.account === id && isOpen(d)).length;
  const overdue = data.invoices.some((i) => i.account === id && i.status === "overdue");
  return Math.max(
    8,
    Math.min(
      98,
      Math.round(
        92 - ((now - latest) / dayMs) * 1.6 + Math.min(14, outstanding * 6) - (overdue ? 22 : 0),
      ),
    ),
  );
}
export function downloadRows(filename: string, headings: string[], rows: (string | number)[][]) {
  const csv = [headings, ...rows]
    .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename + ".csv" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function changeStage(data: CRMData, id: string, stage: string) {
  const deal = data.deals.find((d) => d.id === id);
  if (!deal || deal.stage === stage) return;
  deal.stage = stage;
  const time = demoNow();
  if (!isOpen(deal)) deal.close = time;
  data.log.unshift({
    id: "l" + ++data.seq,
    title:
      deal.name +
      (stage === "won" ? " won" : stage === "lost" ? " lost" : " moved to " + stageOf(stage).name),
    kind: "deal",
    body: cash(deal.value) + " · " + companyName(data, deal.account),
    t: time,
    who: data.me,
    contact: deal.contact,
    deal: deal.id,
  });
}

export function setTaskDone(data: CRMData, id: string) {
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  if (task.done)
    data.log.unshift({
      id: "l" + ++data.seq,
      kind: "task",
      title: "Done: " + task.title,
      t: demoNow(),
      who: data.me,
      contact: task.contact,
      deal: task.deal,
    });
}
