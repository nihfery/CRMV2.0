"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useCRM, demoNow } from "./crm";
import { Avatar, Icon, RouteLink } from "./ui";
import { useDarkMode } from "./appearance";
import { localHref, sections } from "./routes";

export const createActions = [
  ["Deal", "briefcase", "new-deal"],
  ["Contact", "userPlus", "new-contact"],
  ["Company", "building", "new-account"],
  ["Meeting or task", "calendar", "new-task"],
  ["Call log", "phone", "new-call"],
  ["Email", "mail", "compose"],
  ["Campaign", "send", "new-campaign"],
] as const;
const tools = [
  ["Search", "search", "", "⌘K"],
  ["Integrations", "share", "data/integrations", ""],
  ["Import", "upload", "data/import", ""],
  ["Starred", "star", "starred", ""],
  ["New", "plus", "", "N"],
  ["Calls", "phone", "calls", ""],
  ["Data health", "database", "data/records", ""],
  ["Calendar", "calendar", "calendar", ""],
  ["Campaigns", "send", "campaigns", ""],
  ["Activity", "userAlert", "activity", ""],
] as const;

export function relativeTime(t: number) {
  const now = demoNow(),
    mins = Math.max(0, Math.floor((now - t) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return mins + " min ago";
  if (mins < 12 * 60) return Math.floor(mins / 60) + " h ago";
  const date = new Date(t),
    today = new Date(now);
  const days = Math.round(
    (new Date(today).setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86400000,
  );
  if (days === 1)
    return "Yesterday, " + date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return days < 1 ? Math.floor(mins / 60) + " h ago" : days + " days ago";
}

type Popup = { type: "new" | "account" | "notices"; left: number; top: number };
export function Navigation() {
  const {
    page,
    sub,
    label,
    data,
    open,
    close,
    go,
    update,
    setSignedIn,
    setAppearance,
    appearance,
    dialog,
  } = useCRM();
  const [pinned, setPinned] = useState(false);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [tip, setTip] = useState<{ label: string; x: number; y: number } | null>(null);
  const menuTrigger = useRef<HTMLElement | null>(null);
  const nav = useRef<HTMLElement>(null),
    rail = useRef<HTMLElement>(null);
  const [pill, setPill] = useState({ left: 0, width: 0 });
  const unread = data.threads.filter((t) => t.unread && t.folder === "inbox").length;
  const alerts = data.notices.filter((n) => !n.read).length;
  const dark = useDarkMode(appearance.theme);
  const me = data.team.find((member) => member.id === data.me);
  const toggleRail = () => {
    const next = document.documentElement.dataset.rail !== "open";
    document.documentElement.dataset.rail = next ? "open" : "closed";
    try {
      localStorage.setItem("clivo:rail", next ? "open" : "closed");
    } catch {}
    setPinned(next);
  };
  useLayoutEffect(() => {
    const timer = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem("clivo:rail") === "open";
        setPinned(saved);
        document.documentElement.dataset.rail = saved ? "open" : "closed";
      } catch {}
    });
    return () => cancelAnimationFrame(timer);
  }, []);
  useLayoutEffect(() => {
    const element = nav.current;
    if (!element) return;
    const measure = () => {
      const item = element.querySelector<HTMLElement>('[aria-current="page"]');
      setPill(item ? { left: item.offsetLeft, width: item.offsetWidth } : { left: 0, width: 0 });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [page]);
  function showMenu(type: Popup["type"], trigger?: HTMLElement | null) {
    if (popup?.type === type) {
      setPopup(null);
      return;
    }
    menuTrigger.current = trigger ?? null;
    setTip(null);
    close();
    const rect = trigger?.getBoundingClientRect();
    const width = type === "notices" ? 400 : 214;
    const side = type === "new";
    const x = side ? (rect?.right ?? 72) + 8 : (rect?.right ?? innerWidth - 18) - width;
    const y = side ? (rect?.top ?? innerHeight / 2) : (rect?.bottom ?? 58) + 8;
    setPopup({
      type,
      left: Math.max(10, Math.min(innerWidth - width - 10, x)),
      top: Math.max(8, Math.min(y, innerHeight - (side ? 335 : type === "account" ? 405 : 505))),
    });
  }
  useEffect(() => {
    const closeMenus = () => setPopup(null);
    window.addEventListener("clivo:navigate", closeMenus);
    window.addEventListener("popstate", closeMenus);
    window.addEventListener("resize", closeMenus);
    return () => {
      window.removeEventListener("clivo:navigate", closeMenus);
      window.removeEventListener("popstate", closeMenus);
      window.removeEventListener("resize", closeMenus);
    };
  }, []);
  useEffect(() => {
    let lastG = 0;
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(),
        target = e.target as HTMLElement | null;
      if (k === "escape") {
        setPopup(null);
        setTip(null);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && k === "k") {
        e.preventDefault();
        setPopup(null);
        open("search");
        return;
      }
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        target?.closest("input,textarea,select,[contenteditable=true]") ||
        dialog
      )
        return;
      const shortcuts: Record<string, string> = {
        o: "overview",
        a: "accounts",
        r: "revenue",
        c: "contacts",
        p: "pipeline",
        i: "inbox",
        j: "projects",
        k: "calendar",
        s: "settings",
      };
      if (Date.now() - lastG < 1300 && shortcuts[k]) {
        e.preventDefault();
        go(shortcuts[k]);
        lastG = 0;
        return;
      }
      if (k === "g") {
        lastG = Date.now();
        return;
      }
      if (["/", "?", "[", "n"].includes(k)) {
        e.preventDefault();
        setPopup(null);
        if (k === "/") open("search");
        if (k === "?") open("shortcuts");
        if (k === "[") toggleRail();
        if (k === "n") {
          const r = rail.current?.querySelector('[aria-label="New"]')?.getBoundingClientRect();
          setPopup({
            type: "new",
            left: Math.min(innerWidth - 230, r?.width ? r.left + 58 : 16),
            top: Math.max(10, Math.min(innerHeight - 335, r?.top || 80)),
          });
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [dialog, go, open]);
  function theme(mode: string, e?: MouseEvent<HTMLElement>) {
    setPopup(null);
    if (
      !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      appearance.motion === "calm"
    ) {
      setAppearance({ theme: mode });
      return;
    }
    const rect = e?.currentTarget.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : innerWidth - 45,
      y = rect ? rect.top + rect.height / 2 : 42;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => setAppearance({ theme: mode }));
    void transition.ready
      .then(() =>
        document.documentElement.animate(
          {
            clipPath: [
              "circle(0px at " + x + "px " + y + "px)",
              "circle(" + radius + "px at " + x + "px " + y + "px)",
            ],
          },
          {
            duration: 530,
            easing: "cubic-bezier(.22,1,.36,1)",
            pseudoElement: "::view-transition-new(root)",
          },
        ),
      )
      .catch(() => {});
  }
  function command(kind: string) {
    setPopup(null);
    open(kind);
  }
  const menuRow = (text: string, icon: string, run: () => void) => (
    <button key={text} role="menuitem" type="button" onClick={run}>
      <Icon name={icon} size={16} />
      {text}
    </button>
  );
  return (
    <>
      <header className="clivo-top">
        <RouteLink className="brand" href="/clivo/overview" aria-label="Clivo — overview">
          <span className="mark">
            <Icon name="logo" size={22} />
          </span>
          <b>clivo</b>
          <span className="top-title">{label}</span>
        </RouteLink>
        <nav className="primary-nav" aria-label="Main" ref={nav}>
          <span
            className="primary-pill"
            style={{ width: pill.width, transform: "translateX(" + pill.left + "px)" }}
          />
          {sections.slice(0, 7).map(([id, name]) => (
            <a key={id} href={localHref(id)} aria-current={id === page ? "page" : undefined}>
              {name}
            </a>
          ))}
        </nav>
        <div className="top-tools">
          <RouteLink
            href="/clivo/inbox"
            className="rbtn desktop-tool"
            aria-label={"Messages, " + unread + " unread"}
            title="Messages"
          >
            <Icon name="mail" size={16} />
            {unread > 0 && <i className="alarm-dot" />}
          </RouteLink>
          <button
            type="button"
            className="rbtn"
            aria-label={"Notifications, " + alerts + " unread"}
            title="Notifications"
            onClick={(e) => showMenu("notices", e.currentTarget)}
          >
            <Icon name="bell" size={16} />
            {alerts > 0 && <i className="alarm-dot" />}
          </button>
          <button
            className="rbtn desktop-tool"
            type="button"
            role="switch"
            aria-label="Dark mode"
            aria-checked={dark}
            title={dark ? "Light mode" : "Dark mode"}
            onClick={(e) => theme(dark ? "light" : "dark", e)}
          >
            <Icon name={dark ? "moon" : "sun"} size={16} />
          </button>
          <RouteLink
            href="/clivo/settings/appearance"
            className="rbtn"
            aria-current={page === "settings" ? "page" : undefined}
            aria-label="Settings and appearance"
            title="Settings and appearance"
          >
            <Icon name="gear" size={16} />
          </RouteLink>
          <button
            className="top-avatar desktop-tool"
            aria-label={data.profile.name + " — account"}
            onClick={(e) => showMenu("account", e.currentTarget)}
          >
            <Avatar name={data.profile.name} src={me?.photo} size={36} />
          </button>
          <button
            type="button"
            className="rbtn mobile-tool"
            aria-label="All pages"
            title="All pages"
            onClick={() => command("allpages")}
          >
            <Icon name="menu" size={16} />
          </button>
        </div>
      </header>
      <nav
        className={"clivo-rail" + (pinned ? " pinned" : "")}
        aria-label="Tools"
        ref={rail}
        onPointerLeave={() => setTip(null)}
        onBlur={() => setTip(null)}
        onPointerOver={(e) => {
          if (e.pointerType === "touch" || pinned || popup) return;
          const target = (e.target as Element).closest<HTMLElement>(".rail-item");
          if (!target) return;
          const rect = target.getBoundingClientRect();
          const label = target.getAttribute("aria-label") ?? "";
          const shortcut = target.querySelector("kbd")?.textContent;
          setTip({
            label: label + (shortcut ? "  " + shortcut : ""),
            x: rect.right + 10,
            y: rect.top + rect.height / 2,
          });
        }}
      >
        <div className="rail-items">
          {tools.map(([name, icon, path, kbd]) => {
            const selected = !!path && (path === page || path === page + "/" + (sub || "records"));
            const inside = (
              <>
                <span className="rail-icon">
                  <Icon name={icon} size={19} />
                  {name === "Data health" && data.dupes.length > 0 && <i />}
                </span>
                <span className="rail-text">{name}</span>
                {kbd && <kbd>{kbd}</kbd>}
              </>
            );
            return path ? (
              <a
                className="rail-item"
                key={name}
                href={localHref(path)}
                aria-label={name}
                aria-current={selected ? "page" : undefined}
              >
                {inside}
              </a>
            ) : (
              <button
                type="button"
                className="rail-item"
                key={name}
                aria-label={name}
                onClick={(e) =>
                  name === "New" ? showMenu("new", e.currentTarget) : command("search")
                }
              >
                {inside}
              </button>
            );
          })}
        </div>
        <div className="rail-divider" />
        <button
          type="button"
          className="rail-item rail-toggle"
          aria-label={pinned ? "Collapse sidebar" : "Expand sidebar"}
          onClick={toggleRail}
        >
          <span className="rail-icon">
            <Icon name={pinned ? "chevL" : "chevR"} size={18} />
          </span>
          <span className="rail-text">{pinned ? "Collapse" : "Expand"}</span>
          <kbd>[</kbd>
        </button>
      </nav>
      <nav className="mobile-tabs" aria-label="Mobile navigation">
        {[sections[0], sections[3], sections[4], sections[5]].map(([id, name, icon]) => (
          <a key={id} href={localHref(id)} aria-current={page === id ? "page" : undefined}>
            <Icon name={icon} size={18} />
            {name}
          </a>
        ))}
        <button
          onClick={() => command("allpages")}
          aria-label="More"
          aria-current={
            !["overview", "contacts", "pipeline", "inbox"].includes(page) ? "page" : undefined
          }
        >
          <Icon name="more" size={18} />
          More
        </button>
      </nav>
      {tip && !popup && !pinned && !dialog && (
        <span className="rail-tooltip" role="tooltip" style={{ left: tip.x, top: tip.y }}>
          {tip.label}
        </span>
      )}
      {popup && (
        <>
          <div className="pop-dismiss" onClick={() => setPopup(null)} />
          <div
            className={"workspace-pop " + (popup.type === "notices" ? "notice-pop" : "")}
            style={{ left: popup.left, top: popup.top }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setPopup(null);
                menuTrigger.current?.focus();
                return;
              }
              if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button,a[href]")];
              const active = items.indexOf(document.activeElement as HTMLElement);
              const idx =
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? items.length - 1
                    : (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
              items[idx]?.focus();
            }}
          >
            {popup.type === "notices" ? (
              <>
                <div className="notice-head">
                  <b>Notifications</b>
                  <button
                    className="text-action"
                    onClick={() =>
                      update((d) =>
                        d.notices.forEach((n) => {
                          n.read = true;
                        }),
                      )
                    }
                  >
                    Mark all read
                  </button>
                </div>
                {data.notices.map((n) => (
                  <button
                    className={"notice-row" + (n.read ? "" : " unread")}
                    key={n.id}
                    onClick={() => {
                      update((d) => {
                        const item = d.notices.find((i) => i.id === n.id);
                        if (item) item.read = true;
                      });
                      go(n.href);
                    }}
                  >
                    <span className={"notice-icon " + n.tone}>
                      <Icon name={n.icon} size={17} />
                    </span>
                    <span>
                      <b>{n.title}</b>
                      <span>{n.body}</span>
                      <small>{relativeTime(n.t)}</small>
                    </span>
                  </button>
                ))}
                <RouteLink className="notice-settings" href="/clivo/settings/notifications">
                  Notification settings <Icon name="arrowR" size={16} />
                </RouteLink>
              </>
            ) : (
              <div
                role="menu"
                aria-label={popup.type === "new" ? "New" : "Account"}
                className="workspace-menu"
              >
                <div className="mini-label">{popup.type === "new" ? "New" : data.profile.name}</div>
                {popup.type === "new" ? (
                  createActions.map(([name, icon, kind]) =>
                    menuRow(name, icon, () => command(kind)),
                  )
                ) : (
                  <>
                    {menuRow("Profile", "user", () => go("settings/profile"))}
                    {menuRow("Appearance", "sliders", () => go("settings/appearance"))}
                    {menuRow("Security", "shield", () => go("settings/security"))}
                    <hr />
                    {(["Light", "Dark", "Match system"] as const).map((text, i) => {
                      const mode = ["light", "dark", "system"][i];
                      return menuRow(
                        text + (appearance.theme === mode ? "  ✓" : ""),
                        ["sun", "moon", "monitor"][i],
                        () => theme(mode),
                      );
                    })}
                    <hr />
                    {menuRow("Keyboard shortcuts", "grid", () => command("shortcuts"))}
                    {menuRow("Help", "help", () => go("help"))}
                    {menuRow("Sign out", "logout", () => {
                      setPopup(null);
                      setSignedIn(false);
                    })}
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
