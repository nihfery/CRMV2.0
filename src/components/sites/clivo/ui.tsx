"use client";

import Image from "next/image";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import iconPaths from "./data/icons.json";
import { useCRM } from "./crm";
import { localHref } from "./routes";

const glyphs: Record<string, string> = iconPaths;
export function RouteLink({
  href,
  ...props
}: Omit<ComponentPropsWithoutRef<"a">, "href"> & { href: string }) {
  const { go } = useCRM();
  return (
    <Link
      {...props}
      href={localHref(href)}
      prefetch={false}
      onNavigate={(event) => {
        event.preventDefault();
        go(href);
      }}
    />
  );
}
export function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: string;
  size?: number | "sm" | "lg";
  className?: string;
}) {
  const pixels = size === "sm" ? 16 : size === "lg" ? 24 : size;
  return (
    <svg
      className={"ico " + className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      width={pixels}
      height={pixels}
      style={{ width: pixels, height: pixels }}
      dangerouslySetInnerHTML={{ __html: glyphs[name] ?? glyphs.info }}
    />
  );
}

export function Avatar({
  src,
  name,
  size = 36,
}: {
  src?: string | null;
  name: string;
  size?: number;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className="av" style={{ width: size, height: size }} aria-hidden="true">
      {src ? <Image src={src} alt="" width={size} height={size} unoptimized /> : initials}
    </span>
  );
}

export function PageHeader({
  title,
  eyebrow,
  description,
  children,
  metrics,
  back,
  backLabel = "Back",
}: {
  title: string;
  eyebrow?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  metrics?: ReactNode;
  back?: string;
  backLabel?: string;
}) {
  let index = 0;
  return (
    <header className="phead">
      {back && (
        <a href={localHref(back)} className="rbtn phead__back" aria-label={backLabel}>
          <Icon name="back" />
        </a>
      )}
      <div className="phead__text">
        {eyebrow && <span className="phead__eyebrow">{eyebrow}</span>}
        <h1 key={title} aria-label={title}>
          {title.split(" ").map((word, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span className="word" aria-hidden="true">
                {Array.from(word).map((ch, j) => (
                  <span
                    className="clivo-letter"
                    key={j}
                    style={{ animationDelay: index++ * 13 + "ms" }}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            </Fragment>
          ))}
        </h1>
        {description && <p>{description}</p>}
      </div>
      {metrics && <div className="hstats">{metrics}</div>}
      {children && <div className="phead__actions">{children}</div>}
    </header>
  );
}

export function Tabs({
  items,
  active,
}: {
  items: { label: string; href: string; count?: number }[];
  active: string;
}) {
  const nav = useRef<HTMLElement>(null);
  const [line, setLine] = useState({ x: 0, width: 0 });
  useLayoutEffect(() => {
    const parent = nav.current;
    if (!parent) return;
    const measure = () => {
      const current = parent.querySelector<HTMLElement>('[aria-current="page"]');
      if (current) setLine({ x: current.offsetLeft, width: current.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [active, items.length]);
  return (
    <nav className="tabs" aria-label="Sections" ref={nav}>
      {items.map(({ label, href, count }) => {
        const current =
          [label, href, href.split("/").at(-1)].includes(active) || localHref(href) === active;
        return (
          <a key={href} href={localHref(href)} aria-current={current ? "page" : undefined}>
            {label}
            {typeof count === "number" && <span className="badge">{count}</span>}
          </a>
        );
      })}
      <span
        className="tabs__line"
        aria-hidden="true"
        style={{ width: line.width, transform: "translateX(" + line.x + "px)" }}
      />
    </nav>
  );
}

export function Dialog({
  title,
  description,
  children,
  footer,
  wide = false,
  drawer = false,
  onClose,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  drawer?: boolean;
  onClose?: () => void;
}) {
  const { close } = useCRM();
  const dismiss = onClose ?? close;
  const titleId = useId();
  const panel = useRef<HTMLElement>(null);
  const finish = useRef(dismiss);
  useLayoutEffect(() => {
    finish.current = dismiss;
  }, [dismiss]);
  useEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const holder = panel.current;
    if (!holder) return;
    const first = holder.querySelector<HTMLElement>(
      "[autofocus],input:not([type=hidden]),textarea",
    );
    (first ?? holder).focus({ preventScroll: true });
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        finish.current();
      }
      if (event.key !== "Tab" || !holder) return;
      const items = [
        ...holder.querySelectorAll<HTMLElement>(
          'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ),
      ].filter((el) => el.getClientRects().length);
      const start = items[0],
        end = items.at(-1);
      if (
        event.shiftKey &&
        (document.activeElement === start || document.activeElement === holder)
      ) {
        event.preventDefault();
        end?.focus();
      }
      if (!event.shiftKey && document.activeElement === end) {
        event.preventDefault();
        start?.focus();
      }
    }
    document.addEventListener("keydown", key);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = originalOverflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [title]);
  const type = drawer ? "drawer" : "modal";
  const layer = (
    <div
      className={"dialog-layer" + (drawer ? " is-drawer" : "")}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={type + (wide ? " modal--wide" : "")}
        ref={panel}
      >
        <div className={type + "__head"}>
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button type="button" className="ibtn" aria-label="Close" onClick={dismiss}>
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className={type + "__body"}>{children}</div>
        {footer && <div className={type + "__foot"}>{footer}</div>}
      </section>
    </div>
  );
  const workspace = typeof document === "undefined" ? null : document.querySelector(".clivo");
  return workspace ? createPortal(layer, workspace) : layer;
}

export function Switch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange(): void;
}) {
  return (
    <button
      type="button"
      className="switch"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={onChange}
    >
      <i />
    </button>
  );
}

export function CardHeading({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="card-heading">
      <b>{title}</b>
      {note !== undefined && <small>{note}</small>}
      {children}
    </header>
  );
}
