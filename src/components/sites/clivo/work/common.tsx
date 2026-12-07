"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { demoDate, demoNow, useCRM, type CRMData } from "../crm";
import { Avatar, Icon } from "../ui";

export type Contact = CRMData["contacts"][number];
export type Task = CRMData["tasks"][number];
export type Thread = CRMData["threads"][number];
export type Campaign = CRMData["campaigns"][number];
export type Activity = CRMData["log"][number];
export const dayMs = 86_400_000;
export const today = new Date(2026, 11, 3).getTime();
export const initialTime = demoDate;
export const now = demoNow;
export const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const nameOf = (c?: Contact) => (c ? `${c.first} ${c.last}` : "Someone");
export const qty = (n: number) => Math.round(n).toLocaleString("en-US");
export const clock = (t: number) =>
  new Date(t).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
export const stamp = (
  t: number,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) => new Date(t).toLocaleDateString("en-US", options);
export const dayName = (t: number) =>
  midnight(t) === today
    ? "Today"
    : midnight(t) === today - dayMs
      ? "Yesterday"
      : midnight(t) === today + dayMs
        ? "Tomorrow"
        : stamp(t, { weekday: "short", month: "short", day: "numeric" });
export function relative(t: number) {
  const days = Math.round((today - midnight(t)) / dayMs);
  const elapsed = now() - t;
  if (elapsed < 0)
    return days === 0
      ? `today, ${clock(t)}`
      : days === -1
        ? `tomorrow, ${clock(t)}`
        : `in ${-days} days`;
  if (elapsed < 45_000) return "just now";
  const minutes = Math.round(elapsed / 60_000);
  if (minutes < 60) return minutes + " min ago";
  if (days === 0) return Math.round(elapsed / 3_600_000) + " h ago";
  if (days === 1) return `Yesterday, ${clock(t)}`;
  if (days > 1 && days < 7) return `${days} days ago`;
  return stamp(t);
}
export const numberTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const accountOf = (data: CRMData, id?: string) =>
  data.accounts.find((a) => a.id === id)?.name ?? "";
export const personOf = (data: CRMData, id?: string) => data.contacts.find((c) => c.id === id);

export function appendActivity(
  data: CRMData,
  kind: string,
  title: string,
  body?: string,
  contact?: string,
  deal?: string,
) {
  data.log.unshift({
    id: `l${++data.seq}`,
    t: now(),
    who: data.me,
    kind,
    title,
    body,
    contact,
    deal,
  });
}
export function useWorkQuery() {
  const { query, replaceQuery } = useCRM();
  const set = (values: Record<string, string | undefined>) => {
    replaceQuery(
      Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value || null])),
    );
  };
  return { query, set };
}

export function useMedia(media: string, initial = false) {
  return useSyncExternalStore(
    (notify) => {
      const q = window.matchMedia(media);
      q.addEventListener("change", notify);
      return () => q.removeEventListener("change", notify);
    },
    () => window.matchMedia(media).matches,
    () => initial,
  );
}
export function useCalmMotion() {
  const { appearance } = useCRM();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  return reduced || appearance.motion === "calm";
}
export function ContactSelect({
  id,
  value,
  onChange,
  allowNone,
  email = false,
  company = true,
  label = "Contact",
}: {
  id?: string;
  value: string;
  onChange: (s: string) => void;
  allowNone?: boolean;
  email?: boolean;
  company?: boolean;
  label?: string;
}) {
  const { data } = useCRM();
  return (
    <select
      className="wk-input"
      id={id}
      aria-label={id ? undefined : label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {allowNone && <option value="">No one</option>}
      {data.contacts.map((c) => (
        <option value={c.id} key={c.id}>
          {nameOf(c)}
          {email ? ` · ${c.email}` : company ? ` · ${accountOf(data, c.account)}` : ""}
        </option>
      ))}
    </select>
  );
}
export function PersonAvatar({
  data,
  id,
  size = 36,
}: {
  data: CRMData;
  id?: string;
  size?: number;
}) {
  const team = data.team.find((x) => x.id === id),
    c = personOf(data, id);
  return <Avatar src={team?.photo ?? c?.photo} name={team?.name ?? nameOf(c)} size={size} />;
}
export function TinyButton({
  icon,
  label,
  onClick,
  active,
  disabled,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={"wk-tiny" + (active ? " selected" : "")}
      aria-label={label}
      title={label}
      onClick={onClick}
      aria-pressed={active}
      disabled={disabled}
    >
      <Icon name={icon} size={18} />
    </button>
  );
}
export function Chip({
  label,
  active,
  onClick,
  icon,
  count,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  icon?: string;
  count?: number;
}) {
  return (
    <button type="button" className="wk-chip" aria-pressed={active} onClick={onClick}>
      {icon && <Icon name={icon} size={16} />} {label}
      {count !== undefined && <span className="wk-badge">{count}</span>}
    </button>
  );
}
export function SearchField({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="wk-search">
      <Icon name="search" size={18} />
      <input
        type="search"
        className="wk-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  );
}
export function CardHeading({
  title,
  icon,
  meta,
  children,
}: {
  title: string;
  icon?: string;
  meta?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="wk-cardhead">
      {icon && (
        <span className="wk-hicon">
          <Icon name={icon} />
        </span>
      )}
      <div>
        <h2>{title}</h2>
        {meta && <small>{meta}</small>}
      </div>
      {children}
    </header>
  );
}
export function Empty({
  icon,
  title,
  body,
  action,
  onClick,
}: {
  icon: string;
  title: string;
  body: string;
  action?: string;
  onClick?: () => void;
}) {
  return (
    <div className="wk-empty">
      <span>
        <Icon name={icon} size={25} />
      </span>
      <strong>{title}</strong>
      <p>{body}</p>
      {action && (
        <button className="btn" onClick={onClick}>
          {action}
        </button>
      )}
    </div>
  );
}
export type Metric = {
  label: string;
  icon: string;
  value: number;
  format?: (n: number) => string;
  foot: string;
};
function AnimatedValue({ value, format = qty }: { value: number; format?: Metric["format"] }) {
  const span = useRef<HTMLSpanElement>(null);
  const calm = useCalmMotion();
  useEffect(() => {
    const node = span.current;
    if (!node) return;
    if (calm) {
      node.textContent = format(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const paint = (t: number) => {
      const amount = Math.min(1, (t - start) / 720);
      node.textContent = format(value * (1 - Math.pow(1 - amount, 3)));
      if (amount < 1) frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [value, format, calm]);
  return <span ref={span}>{format(value)}</span>;
}
export function Metrics({ items }: { items: Metric[] }) {
  return (
    <div className="wk-kpis">
      {items.map((item) => (
        <div className="wk-kpi" key={item.label}>
          <div>
            <span>
              <Icon name={item.icon} size={16} />
            </span>
            {item.label}
          </div>
          <b>
            <AnimatedValue value={item.value} format={item.format} />
          </b>
          <small>{item.foot}</small>
        </div>
      ))}
    </div>
  );
}
export function Field({
  label,
  children,
  error,
}: {
  label: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <label className="wk-field">
      <span>{label}</span>
      {children}
      {error && (
        <small role="alert" className="wk-error">
          {error}
        </small>
      )}
    </label>
  );
}
export function Segment({
  options,
  value,
  onChange,
  label,
  icons,
}: {
  options: Record<string, string>;
  value: string;
  onChange: (v: string) => void;
  label?: string;
  icons?: Record<string, string>;
}) {
  const group = useRef<HTMLDivElement>(null),
    thumb = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const root = group.current,
      lift = thumb.current;
    if (!root || !lift) return;
    const position = () => {
      const selected = root.querySelector<HTMLButtonElement>('[aria-checked="true"]');
      if (!selected) return;
      lift.style.width = selected.offsetWidth + "px";
      lift.style.height = selected.offsetHeight + "px";
      lift.style.transform = `translate(${selected.offsetLeft}px,${selected.offsetTop}px)`;
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(root);
    return () => observer.disconnect();
  }, [value]);
  return (
    <div className="wk-seg" role="radiogroup" aria-label={label} ref={group}>
      <span className="wk-seg-thumb" aria-hidden="true" ref={thumb} />
      {Object.entries(options).map(([k, v], i) => (
        <button
          type="button"
          role="radio"
          key={k}
          aria-checked={k === value}
          tabIndex={k === value ? 0 : -1}
          onClick={() => onChange(k)}
          onKeyDown={(e) => {
            const names = Object.keys(options);
            const next =
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? names.length - 1
                  : ["ArrowRight", "ArrowDown"].includes(e.key)
                    ? (i + 1) % names.length
                    : ["ArrowLeft", "ArrowUp"].includes(e.key)
                      ? (i - 1 + names.length) % names.length
                      : undefined;
            if (next === undefined) return;
            e.preventDefault();
            onChange(names[next]);
            group.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
          }}
        >
          {icons?.[k] && <Icon name={icons[k]} size={16} />}
          {v}
        </button>
      ))}
    </div>
  );
}
export const taskKinds: Record<string, { label: string; icon: string; tone: string }> = {
  meeting: { label: "Meeting", icon: "users", tone: "blue" },
  visit: { label: "Site visit", icon: "map", tone: "lemon" },
  call: { label: "Call", icon: "phone", tone: "sand" },
  email: { label: "Follow-up email", icon: "mail", tone: "teal" },
  todo: { label: "To-do", icon: "check", tone: "plain" },
};
export const outcomes = {
  connected: "Talked",
  voicemail: "Voicemail",
  missed: "No answer",
} as Record<string, string>;
export const audiences: Record<string, number> = {
  "Customers · all": 1260,
  "Prospects · California": 1840,
  "Customers · no battery": 624,
  "Industry · cold storage + food": 412,
  "Customers · fleets": 188,
  "New leads · last 30 days": 96,
};
