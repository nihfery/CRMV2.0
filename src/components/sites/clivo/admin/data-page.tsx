"use client";

import { useRef, useState } from "react";
import { useCRM, demoDate, demoNow, type CRMData } from "../crm";
import { Avatar, CardHeading, Icon, Switch } from "../ui";
import { relativeTime } from "../navigation";
import leads from "../data/sample-leads.json";

type Contact = CRMData["contacts"][number];
const fullName = (c: Contact) => c.first + " " + c.last;
function PhoneForm({ contact }: { contact: Contact }) {
  const { data, update, toast } = useCRM(),
    [error, setError] = useState("");
  return (
    <div className="phone-fix">
      <Avatar name={fullName(contact)} src={contact.photo} size={28} />
      <span className="admin-row-text">
        <b>{fullName(contact)}</b>
        <small>{data.accounts.find((a) => a.id === contact.account)?.name}</small>
      </span>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const phone = String(new FormData(e.currentTarget).get("phone") ?? "").trim();
          if (phone.replace(/\D/g, "").length < 7) {
            setError("Enter a valid phone number.");
            return;
          }
          update((d) => {
            const c = d.contacts.find((c) => c.id === contact.id);
            if (c) c.phone = phone;
          });
          toast("Phone saved");
        }}
      >
        <input
          name="phone"
          type="tel"
          className="input"
          aria-label={"Phone for " + fullName(contact)}
          placeholder="+1 555 0100"
          onChange={() => setError("")}
        />
        <button className="ibtn" aria-label={"Save phone for " + contact.first}>
          <Icon name="check" size={15} />
        </button>
      </form>
      {error && (
        <small className="bad" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
function Records() {
  const { data, update, toast, open } = useCRM();
  const missing = data.contacts.filter((c) => c.phone.replace(/\D/g, "").length < 7);
  const quiet = data.contacts
    .filter((c) => demoDate - c.seen > 21 * 86400000)
    .sort((a, b) => a.seen - b.seen);
  const complete = data.contacts.filter(
    (c) => c.email && c.phone.replace(/\D/g, "").length >= 7 && c.sources.length,
  ).length;
  const score = data.contacts.length
    ? Math.round(Math.max(0, complete / data.contacts.length - data.dupes.length * 0.02) * 100)
    : 100;
  const details = [
    ["users", data.contacts.length + " contacts"],
    ["phone", missing.length ? missing.length + " without a phone" : "Every phone filled"],
    ["database", data.dupes.length ? data.dupes.length + " likely duplicates" : "No duplicates"],
    ["clock", quiet.length + " quiet for 3+ weeks"],
  ];
  return (
    <div className="health-grid">
      <div className="stack">
        <section className="card">
          <CardHeading title="Record score" />
          <div className="health-score">
            <div className="score-ring">
              <svg viewBox="0 0 150 150">
                <circle
                  cx="75"
                  cy="75"
                  r="66"
                  fill="none"
                  stroke="var(--card-3)"
                  strokeWidth="14"
                />
                <circle
                  cx="75"
                  cy="75"
                  r="66"
                  fill="none"
                  stroke={score >= 85 ? "var(--good)" : "var(--warn)"}
                  strokeWidth="14"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray={score + " 100"}
                  transform="rotate(-90 75 75)"
                />
              </svg>
              <span>
                <b>{score}</b>
                <small>of 100</small>
              </span>
            </div>
            <ul>
              {details.map(([icon, label]) => (
                <li key={icon}>
                  <Icon name={icon} size={16} />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="card">
          <CardHeading title="Missing a phone" note={missing.length} />
          {missing.length ? (
            missing.map((c) => <PhoneForm key={c.id} contact={c} />)
          ) : (
            <div className="empty">
              <Icon name="check" />
              Every phone filled
            </div>
          )}
        </section>
      </div>
      <div className="stack">
        <section className="card">
          <CardHeading title="Possible duplicates" note={data.dupes.length} />
          {data.dupes.map((u) => {
            const c = data.contacts.find((v) => v.id === u.keep);
            if (!c) return null;
            return (
              <div className="dupe-row" key={u.id}>
                <div className="dupe-pair">
                  <div className="cell">
                    <Avatar name={fullName(c)} src={c.photo} />
                    <span className="admin-row-text">
                      <b>{fullName(c)}</b>
                      <small>{c.email}</small>
                    </span>
                  </div>
                  <span className="dupe-eq">
                    <Icon name="swap" size={14} />
                  </span>
                  <div className="cell">
                    <Avatar name={u.name} src={u.name === fullName(c) ? c.photo : undefined} />
                    <span className="admin-row-text">
                      <b>{u.name}</b>
                      <small>{u.email}</small>
                    </span>
                  </div>
                </div>
                <div className="admin-between">
                  <small className="muted">{u.why}</small>
                  <button
                    className="btn btn--sm btn--primary"
                    onClick={() => {
                      const index = data.dupes.indexOf(u);
                      update((d) => {
                        d.dupes = d.dupes.filter((i) => i.id !== u.id);
                      });
                      toast("Merged into " + fullName(c), () =>
                        update((d) => {
                          if (!d.dupes.some((i) => i.id === u.id)) d.dupes.splice(index, 0, u);
                        }),
                      );
                    }}
                  >
                    Merge
                  </button>
                </div>
              </div>
            );
          })}
          {!data.dupes.length && (
            <div className="empty">
              <Icon name="check" />
              <b>No duplicates</b>
              <p>Every person is in Clivo once.</p>
            </div>
          )}
        </section>
        <section className="card">
          <CardHeading title="Going quiet" note="No touch in 21 days" />
          {quiet.slice(0, 8).map((c) => (
            <div key={c.id} className="admin-row">
              <Avatar name={fullName(c)} src={c.photo} />
              <span className="admin-row-text">
                <a href={"/clivo/contacts/profile/" + c.id}>
                  <b>{fullName(c)}</b>
                </a>
                <small>
                  {data.accounts.find((a) => a.id === c.account)?.name} ·{" "}
                  {new Date(c.seen).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </small>
              </span>
              <button
                className="ibtn"
                aria-label={"Log a call with " + c.first}
                onClick={() => open("new-call", c.id)}
              >
                <Icon name="phone" size={15} />
              </button>
              <button
                className="ibtn"
                aria-label={"Email " + c.first}
                onClick={() => open("compose", c.id)}
              >
                <Icon name="mail" size={15} />
              </button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
function ImportLeads() {
  const { data, update, toast } = useCRM();
  const file = useRef<HTMLInputElement>(null),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(false),
    [over, setOver] = useState(false),
    [error, setError] = useState(""),
    [ids, setIds] = useState<string[]>([]);
  function upload(filename: string) {
    if (busy) return;
    if (!/\.(csv|xlsx?)$/i.test(filename)) {
      setError("“" + filename + "” isn’t a spreadsheet. Use a .csv or .xlsx file.");
      return;
    }
    setError("");
    setName(filename);
    setBusy(true);
    const imported: string[] = [];
    window.setTimeout(
      () => {
        update((d) => {
          for (const person of leads) {
            const account = d.accounts.find((a) => a.id === person.account) ?? d.accounts[0];
            if (!account) continue;
            const id = "c" + ++d.seq;
            imported.push(id);
            d.contacts.push({
              ...person,
              id,
              account: account.id,
              city: account.city,
              phone: "",
              status: "lead",
              starred: false,
              photo: "",
              sources: ["event"],
              owner: d.me,
              seen: demoNow(),
              created: demoNow(),
              note: "",
            });
          }
          d.imports.unshift({
            id: "x" + ++d.seq,
            file: filename,
            rows: imported.length,
            t: demoNow(),
          });
          d.log.unshift({
            id: "l" + ++d.seq,
            kind: "import",
            title: "Imported " + imported.length + " leads",
            body: filename,
            t: demoNow(),
            who: d.me,
          });
        });
        setIds(imported);
        setBusy(false);
        toast(imported.length + " leads imported");
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 25 : 850,
    );
  }
  return (
    <div className="import-grid">
      <section className="card">
        <CardHeading title="Upload a file" note=".csv or .xlsx" />
        <div
          className={"file-drop" + (over ? " over" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (e.dataTransfer.files[0]) upload(e.dataTransfer.files[0].name);
          }}
        >
          <i>
            <Icon name="upload" size={26} />
          </i>
          <b>
            {busy
              ? "Uploading " + name + "…"
              : name
                ? name + " imported"
                : "Drop a spreadsheet here"}
          </b>
          <small>
            {busy
              ? "Reading rows and checking for duplicates"
              : "Columns: first name, last name, email, phone, company"}
          </small>
          {name && (
            <div className={"upload-progress" + (busy ? " busy" : "")}>
              <i />
            </div>
          )}
          <div className="admin-actions">
            <button
              className="btn btn--primary"
              disabled={busy}
              onClick={() => file.current?.click()}
            >
              <Icon name="file" size={15} />
              Choose a file
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={() => upload("clivo-sample-leads.csv")}
            >
              Try a sample file
            </button>
          </div>
          <input
            hidden
            type="file"
            accept=".csv,.xls,.xlsx"
            ref={file}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f.name);
              e.target.value = "";
            }}
          />
          {error && (
            <small role="alert" className="bad">
              {error}
            </small>
          )}
        </div>
        {ids.length > 0 && (
          <>
            <div className="mini-label">New leads</div>
            {ids.map((id) => {
              const c = data.contacts.find((row) => row.id === id);
              return (
                c && (
                  <div className="admin-row" key={id}>
                    <Avatar name={fullName(c)} />
                    <span className="admin-row-text">
                      <b>{fullName(c)}</b>
                      <small>
                        {c.title} · {data.accounts.find((a) => a.id === c.account)?.name}
                      </small>
                    </span>
                    <a className="text-action" href={"/clivo/contacts/profile/" + id}>
                      Profile <Icon name="arrowR" size={13} />
                    </a>
                  </div>
                )
              );
            })}
          </>
        )}
      </section>
      <section className="card">
        <CardHeading title="Import history" note={data.imports.length} />
        {data.imports.map((row) => (
          <div className="admin-row" key={row.id}>
            <i className="admin-circle">
              <Icon name="file" size={17} />
            </i>
            <span className="admin-row-text">
              <b>{row.file}</b>
              <small>
                {new Date(row.t).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </small>
            </span>
            <span className="pill pill--good">{row.rows} rows</span>
          </div>
        ))}
      </section>
    </div>
  );
}
function Integrations() {
  const { data, update, toast } = useCRM();
  const connected = data.integrations.filter((i) => i.on).length;
  return (
    <>
      <div className="integration-summary">
        <b>
          {connected} of {data.integrations.length}
        </b>{" "}
        <span className="muted">connected</span>
      </div>
      <div className="integration-grid">
        {data.integrations.map((i) => (
          <article className={"card integration" + (i.on ? " is-on" : "")} key={i.id}>
            <div className="admin-between">
              <i className="admin-circle">
                <Icon name={i.icon} />
              </i>
              <Switch
                label={i.name}
                checked={i.on}
                onChange={() => {
                  update((d) => {
                    const item = d.integrations.find((x) => x.id === i.id);
                    if (item) {
                      item.on = !item.on;
                      if (item.on) item.synced = demoNow();
                    }
                  });
                  toast(i.name + (i.on ? " disconnected" : " connected"));
                }}
              />
            </div>
            <b>{i.name}</b>
            <p>{i.desc}</p>
            <div className="admin-between">
              <small className="muted">
                {i.on ? "Synced " + (i.synced ? relativeTime(i.synced) : "never") : "Off"}
              </small>
              {i.on && (
                <button
                  className="btn btn--sm"
                  onClick={() => {
                    update((d) => {
                      const item = d.integrations.find((x) => x.id === i.id);
                      if (item) item.synced = demoNow();
                    });
                    toast(i.name + " synced");
                  }}
                >
                  <Icon name="refresh" size={13} />
                  Sync now
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      <p className="integration-note">
        {connected === data.integrations.length
          ? "Everything is connected."
          : "Turn on " + (data.integrations.length - connected) + " more to sync everything."}
      </p>
    </>
  );
}
export function DataPage({ section }: { section: string }) {
  return section === "integrations" ? (
    <Integrations />
  ) : section === "import" ? (
    <ImportLeads />
  ) : (
    <Records />
  );
}
