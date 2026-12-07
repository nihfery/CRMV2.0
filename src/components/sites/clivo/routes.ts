export const sections = [
  ["overview", "Overview", "grid"],
  ["accounts", "Accounts", "building"],
  ["revenue", "Revenue", "lineChart"],
  ["contacts", "Contacts", "users"],
  ["pipeline", "Pipeline", "funnel"],
  ["inbox", "Inbox", "mail"],
  ["projects", "Projects", "solar"],
  ["calls", "Calls", "phone"],
  ["data", "Data", "database"],
  ["starred", "Starred", "star"],
  ["calendar", "Calendar", "calendar"],
  ["campaigns", "Campaigns", "send"],
  ["activity", "Activity", "userAlert"],
  ["settings", "Settings", "gear"],
  ["help", "Help", "help"],
] as const;

export const subsections: Record<string, [string, string][]> = {
  contacts: [
    ["profile", "Profile"],
    ["directory", "Directory"],
  ],
  revenue: [
    ["forecast", "Forecast"],
    ["invoices", "Invoices"],
    ["quotas", "Quotas"],
  ],
  pipeline: [
    ["board", "Board"],
    ["list", "List"],
  ],
  projects: [
    ["active", "Installs"],
    ["timeline", "Timeline"],
  ],
  data: [
    ["records", "Data health"],
    ["import", "Import"],
    ["integrations", "Integrations"],
  ],
  starred: [
    ["contacts", "People"],
    ["deals", "Deals"],
    ["accounts", "Companies"],
  ],
  calendar: [
    ["week", "Week"],
    ["agenda", "Agenda"],
  ],
  settings: [
    ["profile", "Profile"],
    ["security", "Security"],
    ["notifications", "Notifications"],
    ["appearance", "Appearance"],
    ["data", "Data"],
  ],
  help: [
    ["guides", "Guides"],
    ["contact", "Contact us"],
  ],
};

export function localHref(path: string) {
  return /^\/clivo(?:\/|\?|$)/.test(path) ? path : "/clivo/" + path.replace(/^\/+/, "");
}

export function readRoute(url: string) {
  const parsed = new URL(url, "http://clivo.local");
  const [first, ...rest] = parsed.pathname
    .replace(/^\/clivo\/?/, "")
    .split("/")
    .filter(Boolean);
  const section = sections.find(([id]) => id === first) ?? sections[0];
  const sub = rest
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    .join("/");
  const tabs = subsections[section[0]];
  const active = sub.split("/")[0] || tabs?.[0][0];
  const tab = tabs?.find(([id]) => id === active);
  const title = (tab ? tab[1] + " · " : "") + section[1] + " — Clivo";
  return { page: section[0], label: section[1], sub, query: parsed.searchParams, title };
}
