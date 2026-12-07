import { demoDate, type CRMData } from "../crm";

export const demoDay = new Date(2026, 11, 3);
export const demoTime = demoDate;
export const dayMs = 86_400_000;
const yearStart = new Date(2026, 0, 1).getTime();
const quarterStart = new Date(2026, 9, 1).getTime();
const cashFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short" });
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const fullDateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
});
const clockFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

export const money = (amount: number) => cashFormat.format(amount);
export const shortDate = (stamp: number) => dateFormat.format(stamp);
export const fullDate = (stamp: number) => fullDateFormat.format(stamp);
export const time = (stamp: number) => clockFormat.format(stamp);

export function compact(amount: number) {
  if (Math.abs(amount) >= 1_000_000) return "$" + Number((amount / 1_000_000).toFixed(1)) + "M";
  if (Math.abs(amount) >= 1_000)
    return "$" + Number((amount / 1_000).toFixed(Math.abs(amount) < 10_000 ? 1 : 0)) + "k";
  return money(amount);
}

export function relative(stamp: number) {
  const mins = Math.max(0, Math.round((demoTime - stamp) / 60_000));
  if (mins < 1) return "Just now";
  if (mins < 60) return mins + " min ago";
  if (stamp >= demoDay.getTime()) return Math.round(mins / 60) + " h ago";
  if (stamp >= demoDay.getTime() - dayMs) return "Yesterday, " + time(stamp);
  return shortDate(stamp);
}

export const stages = [
  { id: "lead", label: "New lead", chance: 0.1, color: "var(--t-blue)" },
  { id: "qualified", label: "Qualified", chance: 0.25, color: "var(--t-teal)" },
  { id: "survey", label: "Site survey", chance: 0.4, color: "var(--t-sand)" },
  { id: "proposal", label: "Proposal", chance: 0.6, color: "var(--t-lemon)" },
  { id: "negotiation", label: "Negotiation", chance: 0.8, color: "var(--t-ink)" },
] as const;

export const products: Record<string, { label: string; icon: string; hue: number; color: string }> =
  {
    rooftop: { label: "Rooftop array", icon: "solar", hue: 0, color: "var(--accent)" },
    battery: { label: "Battery storage", icon: "battery", hue: 1, color: "var(--t-teal)" },
    carport: { label: "Carport canopy", icon: "car", hue: 5, color: "var(--t-ink)" },
    ev: { label: "EV charging", icon: "ev", hue: 2, color: "var(--accent2)" },
    audit: { label: "Energy audit", icon: "gauge", hue: 4, color: "var(--s-5, #9ea6ae)" },
    service: { label: "Service plan", icon: "shield", hue: 3, color: "var(--t-sand)" },
  };

export const taskIcons: Record<string, [string, number]> = {
  meeting: ["users", 0],
  visit: ["map", 2],
  call: ["phone", 4],
  email: ["mail", 1],
  todo: ["check", 3],
};
export const activityIcons: Record<string, string> = {
  email: "mail",
  contact: "userPlus",
  call: "phone",
  deal: "funnel",
  task: "check",
  invoice: "receipt",
  project: "solar",
  campaign: "send",
  note: "note",
};

type Deal = CRMData["deals"][number];
export const total = (deals: Deal[]) => deals.reduce((sum, deal) => sum + deal.value, 0);
export const weighted = (deals: Deal[]) =>
  deals.reduce(
    (sum, deal) =>
      sum + Math.round(deal.value * (stages.find((stage) => stage.id === deal.stage)?.chance ?? 0)),
    0,
  );

export function reports(data: CRMData) {
  const won = data.deals.filter(
    (deal) =>
      deal.stage === "won" &&
      deal.close >= yearStart &&
      deal.close < new Date(2027, 0, 1).getTime(),
  );
  const quarter = won.filter((deal) => deal.close >= quarterStart);
  const lost = data.deals.filter(
    (deal) =>
      deal.stage === "lost" &&
      deal.close >= yearStart &&
      deal.close < new Date(2027, 0, 1).getTime(),
  );
  const open = data.deals.filter((deal) => stages.some((stage) => stage.id === deal.stage));
  const monthly = Array.from({ length: 12 }, (_, i) => ({
    label: monthFormat.format(new Date(2026, i, 1)),
    value: total(won.filter((deal) => new Date(deal.close).getMonth() === i)),
  }));
  const quota = data.team
    .filter((person) => person.quota > 0)
    .map((person) => {
      const actual = total(quarter.filter((deal) => deal.owner === person.id));
      const goal = person.quota / 4;
      const inProgress = open.filter((deal) => deal.owner === person.id);
      return {
        person,
        actual,
        goal,
        percent: Math.round((100 * actual) / goal),
        pipeline: weighted(inProgress),
        count: inProgress.length,
      };
    })
    .sort((a, b) => b.percent - a.percent);
  return { won, quarter, lost, open, monthly, quota, quarterValue: total(quarter) };
}

export function saveFile(filename: string, content: string, type: string) {
  const uri = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = uri;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(uri), 2000);
}
