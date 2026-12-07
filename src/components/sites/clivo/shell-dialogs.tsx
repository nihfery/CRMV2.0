"use client";

import { useEffect, useRef, useState } from "react";
import { useCRM } from "./crm";
import { createActions } from "./navigation";
import { sections, subsections, localHref } from "./routes";
import { Avatar, Dialog, Icon, Switch } from "./ui";

const shortcuts = [
  ["Search", "⌘ K or /"],
  ["New…", "N"],
  ["Overview", "G then O"],
  ["Accounts", "G then A"],
  ["Revenue", "G then R"],
  ["Contacts", "G then C"],
  ["Pipeline", "G then P"],
  ["Inbox", "G then I"],
  ["Projects", "G then J"],
  ["Calendar", "G then K"],
  ["Settings", "G then S"],
  ["Expand or collapse the sidebar", "["],
  ["Close", "Esc"],
  ["This list", "?"],
];
type Result = {
  group: string;
  title: string;
  detail: string;
  icon?: string;
  photo?: string;
  run(): void;
};
function Finder() {
  const { data, go, open, close } = useCRM();
  const [value, setValue] = useState(""),
    [selected, setSelected] = useState(0);
  const input = useRef<HTMLInputElement>(null),
    list = useRef<HTMLDivElement>(null);
  const match = (...texts: string[]) =>
    texts.join(" ").toLowerCase().includes(value.trim().toLowerCase());
  const company = (id: string) => data.accounts.find((a) => a.id === id)?.name ?? "";
  const results: Result[] = [];
  const people = value ? data.contacts : data.contacts.filter((c) => c.starred);
  for (const c of people
    .filter((c) => match(c.first, c.last, c.email, company(c.account)))
    .slice(0, value ? 6 : 4)) {
    results.push({
      group: "People",
      title: c.first + " " + c.last,
      detail: c.title + " · " + company(c.account),
      photo: c.photo,
      run: () => go("contacts/profile/" + c.id),
    });
  }
  if (value.trim()) {
    for (const a of data.accounts.filter((a) => match(a.name, a.industry, a.city)).slice(0, 4))
      results.push({
        group: "Companies",
        title: a.name,
        detail: a.industry + " · " + a.city,
        icon: "building",
        run: () => go("accounts/" + a.id),
      });
    for (const d of data.deals
      .filter((d) => match(d.name, company(d.account), d.product))
      .sort((a, b) => b.created - a.created)
      .slice(0, 6))
      results.push({
        group: "Deals",
        title: d.name,
        detail: "$" + d.value.toLocaleString("en-US") + " · " + company(d.account),
        icon: "briefcase",
        run: () => open("deal", d.id),
      });
  }
  const ordered = [
    "overview",
    "accounts",
    "revenue",
    "contacts",
    "pipeline",
    "inbox",
    "projects",
    "calls",
    "calendar",
    "campaigns",
    "starred",
    "data",
    "activity",
    "settings",
    "help",
  ];
  for (const id of ordered) {
    const s = sections.find(([key]) => key === id)!;
    const subs = subsections[id]?.map(([, label]) => label).join(" · ") ?? "Page";
    if (match(s[1], subs))
      results.push({ group: "Go to", title: s[1], detail: subs, icon: s[2], run: () => go(id) });
    if (value.trim())
      for (const [sub, label] of subsections[id] ?? [])
        if (match(label))
          results.push({
            group: "Go to",
            title: label,
            detail: s[1],
            icon: s[2],
            run: () => go(id + "/" + sub),
          });
  }
  for (const [title, icon, kind] of createActions)
    if (match("New " + title))
      results.push({
        group: "Create",
        title: "New " + title.toLowerCase(),
        detail: "Action",
        icon,
        run: () => open(kind),
      });
  useEffect(() => {
    const old = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    input.current?.focus();
    return () => {
      if (old?.isConnected) old.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  return (
    <div
      className="finder-shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="finder"
        aria-label="Search"
        role="dialog"
        aria-modal="true"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            close();
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setSelected((s) =>
              results.length
                ? (s + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length
                : 0,
            );
          }
          if (e.key === "Enter") {
            e.preventDefault();
            results[selected]?.run();
          }
          if (e.key === "Tab") {
            e.preventDefault();
            input.current?.focus();
          }
        }}
      >
        <div className="finder-in">
          <Icon name="search" />
          <input
            ref={input}
            role="combobox"
            aria-controls="finder-list"
            aria-expanded="true"
            aria-activedescendant={"finder-" + selected}
            aria-label="Search"
            placeholder="Search people, companies, deals, pages…"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setSelected(0);
            }}
          />
          <button onClick={close}>
            <kbd>esc</kbd>
          </button>
        </div>
        <div className="finder-list" id="finder-list" role="listbox" ref={list}>
          {results.map((r, i) => (
            <div key={r.group + r.title + i}>
              {r.group !== results[i - 1]?.group && <div className="mini-label">{r.group}</div>}
              <button
                id={"finder-" + i}
                role="option"
                aria-selected={selected === i}
                onPointerMove={() => setSelected(i)}
                onClick={r.run}
              >
                {r.photo ? (
                  <Avatar name={r.title} src={r.photo} size={34} />
                ) : (
                  <span className="finder-icon">
                    <Icon name={r.icon ?? "user"} size={17} />
                  </span>
                )}
                <span>
                  <b>{r.title}</b>
                  <small>{r.detail}</small>
                </span>
                <Icon name="arrowR" size={15} />
              </button>
            </div>
          ))}
          {!results.length && <p className="empty">No results for “{value}”</p>}
        </div>
        <div className="finder-foot">
          <span>↑↓ move</span>
          <span>↵ open</span>
        </div>
      </div>
    </div>
  );
}
function AllPages() {
  const { page, sub, appearance, setAppearance } = useCRM();
  const groups = [
    ["", "overview accounts revenue contacts pipeline inbox projects"],
    ["Tools", "calls calendar campaigns starred data activity"],
    ["You", "settings help"],
  ];
  return (
    <Dialog title="Clivo" description="Every page" drawer>
      <div className="allpages">
        {groups.map(([title, ids]) => (
          <section key={title}>
            {title && <div className="mini-label">{title}</div>}
            {ids.split(" ").map((id) => {
              const route = sections.find((s) => s[0] === id)!;
              return (
                <div className={"allpages-row" + (page === id ? " is-on" : "")} key={id}>
                  <a href={localHref(id)}>
                    <span className="finder-icon">
                      <Icon name={route[2]} size={17} />
                    </span>
                    <b>{route[1]}</b>
                  </a>
                  {subsections[id] && (
                    <div className="allpages-subs">
                      {subsections[id].map(([key, label]) => (
                        <a
                          key={key}
                          href={localHref(id + "/" + key)}
                          aria-current={
                            page === id && (sub || subsections[id][0][0]) === key
                              ? "page"
                              : undefined
                          }
                        >
                          {label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        ))}
        <div className="allpage-switch">
          <b>Dark mode</b>
          <Switch
            label="Dark mode"
            checked={appearance.theme === "dark"}
            onChange={() =>
              setAppearance({ theme: appearance.theme === "dark" ? "light" : "dark" })
            }
          />
        </div>
      </div>
    </Dialog>
  );
}
export function ShellDialogs() {
  const { dialog } = useCRM();
  if (dialog?.kind === "search") return <Finder />;
  if (dialog?.kind === "allpages") return <AllPages />;
  if (dialog?.kind === "shortcuts")
    return (
      <Dialog title="Keyboard shortcuts">
        <div className="shortcut-list">
          {shortcuts.map(([label, key]) => (
            <div key={label}>
              <span>{label}</span>
              <kbd>{key}</kbd>
            </div>
          ))}
        </div>
      </Dialog>
    );
  return null;
}
