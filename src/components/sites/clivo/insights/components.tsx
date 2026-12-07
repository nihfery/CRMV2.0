"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useCRM } from "../crm";
import { Icon } from "../ui";
import { money } from "./metrics";

export function InsightLink({
  path,
  children,
  className,
  label,
}: {
  path: string;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const { go } = useCRM();
  const href = "/clivo/" + path;
  return (
    <a
      className={className}
      href={href}
      aria-label={label}
      onClick={(event) => {
        if (
          event.button === 0 &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault();
          go(href);
        }
      }}
    >
      {children}
    </a>
  );
}

export function RoundAction({
  label,
  icon = "arrowUR",
  onClick,
}: {
  label: string;
  icon?: string;
  onClick: () => void;
}) {
  return (
    <button className="in-round" type="button" aria-label={label} title={label} onClick={onClick}>
      <Icon name={icon} size={17} />
    </button>
  );
}

export function CardHeading({
  title,
  detail,
  children,
}: {
  title: string;
  detail?: string;
  children?: ReactNode;
}) {
  return (
    <div className="in-card-heading">
      <div>
        <h2>{title}</h2>
        {detail && <small>{detail}</small>}
      </div>
      {children}
    </div>
  );
}

export function AnimatedValue({
  value,
  format = "number",
}: {
  value: number;
  format?: "money" | "percent" | "number";
}) {
  const node = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = node.current;
    if (
      !el ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.motion === "calm"
    )
      return;
    let frame = 0;
    const show = (n: number) => {
      el.textContent =
        format === "money"
          ? money(n)
          : Math.round(n).toLocaleString("en-US") + (format === "percent" ? "%" : "");
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const animate = (now: number) => {
        const elapsed = Math.min(1, (now - start) / 900);
        show(value * (1 - Math.pow(1 - elapsed, 4)));
        if (elapsed < 1) frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, format]);
  return (
    <span ref={node}>
      {format === "money"
        ? money(value)
        : value.toLocaleString("en-US") + (format === "percent" ? "%" : "")}
    </span>
  );
}

export function Meter({
  value,
  color,
  height,
}: {
  value: number;
  color?: string;
  height?: number;
}) {
  return (
    <span className="in-meter" style={{ height }} aria-hidden="true">
      <i style={{ width: Math.min(100, Math.max(0, value)) + "%", backgroundColor: color }} />
    </span>
  );
}

export function HeaderStat({
  icon,
  value,
  children,
  flag,
  flagTone = "blue",
}: {
  icon: string;
  value: ReactNode;
  children: ReactNode;
  flag?: string;
  flagTone?: "blue" | "lemon";
}) {
  return (
    <div className="in-header-stat">
      <span className="in-stat-icon">
        <Icon name={icon} size={19} />
      </span>
      <div>
        <span className="in-head-number">
          {value}
          {flag && <b className={"in-flag in-flag-" + flagTone}>{flag}</b>}
        </span>
        <small>{children}</small>
      </div>
    </div>
  );
}

export function TextPair({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return (
    <span className="in-text-pair">
      <b>{title}</b>
      {sub != null && <small>{sub}</small>}
    </span>
  );
}

export function ToneIcon({ name, hue }: { name: string; hue: number }) {
  return (
    <span
      className="in-tone-icon"
      style={{ color: "var(--hi" + hue + ")", backgroundColor: "var(--h" + hue + ")" }}
    >
      <Icon name={name} size={16} />
    </span>
  );
}

export function Check({
  checked,
  label,
  onClick,
}: {
  checked: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="in-check"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
    >
      {checked && <Icon name="check" size={13} />}
    </button>
  );
}

export function Chip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className="in-chip" aria-pressed={active} onClick={onClick}>
      {label}
      <span>{count}</span>
    </button>
  );
}
