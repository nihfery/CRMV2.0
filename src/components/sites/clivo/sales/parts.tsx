"use client";

import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useCRM } from "../crm";
import { Avatar, Icon } from "../ui";
import {
  cash,
  changeStage,
  fullName,
  isOpen,
  openStates,
  productOf,
  shortDate,
  stageOf,
  type Deal,
} from "./model";

export function NumberReveal({
  value,
  format = String,
  duration = 1200,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
}) {
  const { appearance } = useCRM();
  const ref = useRef<HTMLSpanElement>(null);
  const displayed = useRef(0);
  const seen = useRef(false);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const from = displayed.current;
    if (
      appearance.motion === "calm" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      value === from
    ) {
      displayed.current = value;
      node.textContent = format(value);
      return;
    }
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const animate = () => {
      observer?.disconnect();
      const time = seen.current ? 800 : duration;
      const start = performance.now();
      seen.current = true;
      const tick = (t: number) => {
        const fraction = Math.min(1, (t - start) / time);
        displayed.current = Math.round(from + (value - from) * (1 - (1 - fraction) ** 4));
        node.textContent = format(displayed.current);
        if (fraction < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    if (seen.current) {
      animate();
    } else {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) animate();
      });
      observer.observe(node);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [value, format, duration, appearance.motion]);
  return <span ref={ref}>{format(0)}</span>;
}

export function Metric({
  icon,
  children,
  label,
  detail,
  flag,
  tone = "",
}: {
  icon: string;
  children: ReactNode;
  label: string;
  detail: string;
  flag?: string;
  tone?: string;
}) {
  return (
    <div className="s-metric">
      <span className="s-metric-icon">
        <Icon name={icon} size={19} />
      </span>
      <div>
        <b>
          <span>{children}</span>
          {flag && <i className={"s-flag " + tone}>{flag}</i>}
        </b>
        <small>
          {label}
          <br />
          {detail}
        </small>
      </div>
    </div>
  );
}
export function IconButton({
  icon,
  label,
  onClick,
  active = false,
  small = false,
  className = "",
}: {
  icon: string;
  label: string;
  onClick?: (button: HTMLButtonElement) => void;
  active?: boolean;
  small?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={["s-icon-button", small ? "small" : "", active ? "active" : "", className].join(
        " ",
      )}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e.currentTarget);
      }}
    >
      <Icon name={icon} size={small ? 16 : 17} />
    </button>
  );
}
export function Action({
  icon,
  children,
  onClick,
  primary = false,
  className = "",
}: {
  icon?: string;
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={"btn " + (primary ? "btn--primary " : "") + className}
      onClick={onClick}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}
export function MarkStar({
  kind,
  id,
  name,
}: {
  kind: "accounts" | "deals" | "contacts";
  id: string;
  name: string;
}) {
  const { data, update, toast, appearance } = useCRM();
  const removing = useRef(false);
  const marked = data[kind].find((r: { id: string }) => r.id === id)?.starred ?? false;
  const label = (marked ? "Unstar " : "Star ") + name;
  function setStar(next: boolean) {
    update((s) => {
      const row = s[kind].find((r: { id: string }) => r.id === id);
      if (row) row.starred = next;
    });
  }
  function change(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (removing.current) return;
    const card = marked ? event.currentTarget.closest<HTMLElement>(".s-star-grid > article") : null;
    const finish = () => {
      removing.current = false;
      setStar(!marked);
      toast(name + (marked ? " unstarred" : " starred"), () => setStar(marked));
    };
    if (
      card &&
      appearance.motion !== "calm" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      removing.current = true;
      void card
        .animate(
          [
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: "translateY(10px) scale(.9)" },
          ],
          { duration: 320, easing: "ease-in", fill: "forwards" },
        )
        .finished.then(finish, finish);
    } else finish();
  }
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={marked}
      className={"s-star s-icon-button small" + (marked ? " marked" : "")}
      onClick={change}
    >
      <Icon name="star" size={16} />
    </button>
  );
}
export function SalesLink({
  href,
  children,
  className,
  label,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const { go } = useCRM();
  const path = href.startsWith("/") ? href : "/clivo/" + href;
  return (
    <a
      href={path}
      aria-label={label}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.shiftKey || e.ctrlKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        go(path);
      }}
    >
      {children}
    </a>
  );
}
export function Search({ placeholder }: { placeholder: string }) {
  const { query, replaceQuery } = useCRM();
  return (
    <label className="s-search">
      <Icon name="search" size={17} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={query.get("q") ?? ""}
        onChange={(e) => replaceQuery({ q: e.target.value || null })}
      />
      {query.get("q") && (
        <button type="button" aria-label="Clear search" onClick={() => replaceQuery({ q: null })}>
          <Icon name="close" size={15} />
        </button>
      )}
    </label>
  );
}
export function Chip({
  active,
  value,
  count,
  image,
  onClick,
}: {
  active: boolean;
  value: string;
  count?: number;
  image?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={"s-chip" + (image ? " with-image" : "")}
      aria-pressed={active}
      onClick={onClick}
    >
      {image && <Avatar src={image} name={value} size={20} />}
      {value}
      {count !== undefined && <span className="s-badge">{count}</span>}
    </button>
  );
}
export function Column({
  label,
  sortKey,
  current,
  numeric = false,
  ascending = false,
  onSort,
}: {
  label: string;
  sortKey?: string;
  current?: string;
  numeric?: boolean;
  ascending?: boolean;
  onSort?: (key: string) => void;
}) {
  const active = !!sortKey && sortKey === current;
  return (
    <th
      className={numeric ? "right" : undefined}
      aria-sort={sortKey ? (active ? (ascending ? "ascending" : "descending") : "none") : undefined}
    >
      {sortKey ? (
        <button type="button" aria-pressed={active} onClick={() => onSort?.(sortKey)}>
          {label}
          <Icon name="sort" size={13} />
        </button>
      ) : (
        label
      )}
    </th>
  );
}
export function Owner({ id, full = false }: { id: string; full?: boolean }) {
  const { data } = useCRM();
  const member = data.team.find((m) => m.id === id);
  return member ? (
    <span className="s-cell">
      <Avatar src={member.photo} name={member.name} size={28} />
      {full ? member.name : member.name.split(" ")[0]}
    </span>
  ) : (
    <>—</>
  );
}
export function PersonCell({
  name,
  caption,
  src,
  href,
  mono,
}: {
  name: string;
  caption: string;
  src?: string | null;
  href?: string;
  mono?: boolean;
}) {
  return (
    <div className="s-cell">
      {mono ? (
        <span className="s-monogram">{name[0]}</span>
      ) : (
        <Avatar name={name} src={src} size={36} />
      )}
      <span className="s-cell-text">
        <b>{href ? <SalesLink href={href}>{name}</SalesLink> : name}</b>
        <small>{caption}</small>
      </span>
    </div>
  );
}
export function Health({ value }: { value: number }) {
  return (
    <span className="s-health" title={"Relationship health " + value + " of 100"}>
      <span
        className="s-meter"
        role="meter"
        aria-label="Relationship health"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span
          style={{
            width: value + "%",
            backgroundColor:
              value >= 70 ? "var(--good)" : value < 45 ? "var(--bad)" : "var(--warn)",
          }}
        />
      </span>
      <b>{value}</b>
    </span>
  );
}
export function Tag({ children, tone = "plain" }: { children: ReactNode; tone?: string }) {
  return <span className={"s-tag " + tone}>{children}</span>;
}
export function SectionTitle({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children?: ReactNode;
}) {
  return (
    <div className="s-section-title">
      <div>
        <h2>{title}</h2>
        {count !== undefined && <small>{count}</small>}
      </div>
      {children}
    </div>
  );
}
export function Empty({
  title,
  detail,
  icon = "search",
  children,
}: {
  title: string;
  detail: string;
  icon?: string;
  children?: ReactNode;
}) {
  return (
    <div className="s-empty">
      <span>
        <Icon name={icon} size={23} />
      </span>
      <b>{title}</b>
      <p>{detail}</p>
      {children}
    </div>
  );
}
export function Popover({
  anchor,
  close,
  children,
  label,
}: {
  anchor: HTMLElement;
  close: () => void;
  children: ReactNode;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    const reposition = () => {
      const rect = anchor.getBoundingClientRect();
      const menu = ref.current?.getBoundingClientRect();
      if (!menu) return;
      setPosition({
        left: Math.max(8, Math.min(innerWidth - menu.width - 8, rect.right - menu.width)),
        top: Math.max(
          8,
          rect.bottom + menu.height + 6 < innerHeight
            ? rect.bottom + 6
            : rect.top - menu.height - 6,
        ),
      });
    };
    reposition();
    window.addEventListener("resize", reposition);
    document.addEventListener("scroll", reposition, true);
    function outside(e: PointerEvent) {
      if (
        e.target instanceof Node &&
        !ref.current?.contains(e.target) &&
        !anchor.contains(e.target)
      )
        close();
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
        anchor.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("resize", reposition);
      document.removeEventListener("scroll", reposition, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [anchor, close]);
  return createPortal(
    <div
      role="dialog"
      aria-label={label}
      ref={ref}
      className="s-pop"
      style={position ?? { visibility: "hidden" }}
    >
      {children}
    </div>,
    document.body,
  );
}
export type MenuItem = { label: string; icon: string; run: () => void };
export function Menu({
  title,
  items,
  className,
}: {
  title: string;
  items: MenuItem[];
  className?: string;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  return (
    <>
      <IconButton
        icon="dots"
        label={"More for " + title}
        className={className}
        onClick={(el) => setAnchor(anchor ? null : el)}
      />
      {anchor && (
        <Popover anchor={anchor} close={() => setAnchor(null)} label={title}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              className="s-menu-item"
              onClick={() => {
                setAnchor(null);
                item.run();
              }}
            >
              <Icon name={item.icon} size={16} />
              {item.label}
            </button>
          ))}
        </Popover>
      )}
    </>
  );
}
export function TeamFaces({
  ids,
  size = 26,
  limit = 4,
}: {
  ids: string[];
  size?: number;
  limit?: number;
}) {
  const { data } = useCRM();
  const members = ids.map((id) => data.team.find((m) => m.id === id)).filter((m) => !!m);
  return (
    <span className="s-faces" aria-label={members.map((m) => m.name).join(", ")}>
      {members.slice(0, limit).map((m) => (
        <Avatar key={m.id} name={m.name} src={m.photo} size={size} />
      ))}
      {members.length > limit && <b>+{members.length - limit}</b>}
    </span>
  );
}
export function ProductIcon({ id, size = 32 }: { id: string; size?: number }) {
  const product = productOf(id);
  return (
    <span
      aria-label={product.name}
      className={"s-product " + product.hue}
      style={{ width: size, height: size }}
    >
      <Icon name={product.icon} size={size < 36 ? 15 : 18} />
    </span>
  );
}
export function DealTile({ deal, menu = false }: { deal: Deal; menu?: boolean }) {
  const { data, update, open, toast } = useCRM();
  const product = productOf(deal.product);
  const pieces = deal.name.split(" · ");
  const secondary = pieces[1] || (isOpen(deal) ? stageOf(deal.stage).name : product.name);
  const items: MenuItem[] = [
    { label: "Open deal", icon: "arrowUR", run: () => open("deal", deal.id) },
  ];
  const index = openStates.findIndex((s) => s.id === deal.stage);
  function move(id: string) {
    update((d) => changeStage(d, deal.id, id));
    toast(deal.name + " → " + stageOf(id).name, () =>
      update((d) => changeStage(d, deal.id, deal.stage)),
    );
  }
  if (index >= 0 && index < 4)
    items.push({
      label: "Move to " + openStates[index + 1].name,
      icon: "chevR",
      run: () => move(openStates[index + 1].id),
    });
  if (index >= 0) items.push({ label: "Mark won", icon: "award", run: () => move("won") });
  items.push(
    {
      label: deal.starred ? "Unstar" : "Star",
      icon: "star",
      run: () =>
        update((d) => {
          const found = d.deals.find((x) => x.id === deal.id);
          if (found) found.starred = !found.starred;
        }),
    },
    {
      label: "Schedule something",
      icon: "calendar",
      run: () =>
        open("new-task", undefined, { deal: deal.id, contact: deal.contact || data.focus }),
    },
  );
  return (
    <article className={"s-deal-tile tone-" + product.tone}>
      <button
        type="button"
        className="s-tile-hit"
        aria-label={[deal.name, cash(deal.value), stageOf(deal.stage).name].join(", ")}
        onClick={() => open("deal", deal.id)}
      />
      <div className="s-tile-title">
        <small>{shortDate(deal.created)}</small>
        <b>{pieces[0]}</b>
        <span>{secondary}</span>
      </div>
      {deal.stage === "won" && <span className="s-tile-won">Won</span>}
      {menu && <Menu title={deal.name} items={items} className="s-tile-menu" />}
      <div className="s-tile-bottom">
        <b>{cash(deal.value)}</b>
        <TeamFaces ids={deal.team} />
      </div>
    </article>
  );
}
export function contactLabel(data: ReturnType<typeof useCRM>["data"], id: string) {
  const person = data.contacts.find((c) => c.id === id);
  return person ? fullName(person) : "—";
}
