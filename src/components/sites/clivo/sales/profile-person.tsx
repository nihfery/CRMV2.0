"use client";

import { useRef, useState } from "react";
import { demoNow, useCRM } from "../crm";
import { Avatar, Icon } from "../ui";
import {
  clock,
  companyName,
  dayMs,
  fullName,
  health,
  now,
  shortDate,
  sources,
  taskKinds,
  today,
  type Contact,
} from "./model";
import { Health, IconButton, MarkStar, Menu, Owner, Popover, SectionTitle } from "./parts";

const fields = [
  ["first", "First name", "user"],
  ["last", "Last name", "user"],
  ["title", "Job title", "briefcase"],
  ["email", "Email", "mail"],
  ["phone", "Phone number", "phone"],
] as const;
type Property = (typeof fields)[number][0];

export function ProfilePerson({ person }: { person: Contact }) {
  const { data, update, go, open, toast } = useCRM();
  const [edit, setEdit] = useState<Property | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pop, setPop] = useState<{ kind: "note" | "sources"; anchor: HTMLElement } | null>(null);
  const [note, setNote] = useState("");
  const details = useRef<HTMLElement>(null);
  const name = fullName(person);
  const next = data.tasks
    .filter((t) => t.contact === person.id && !t.done && t.t > now)
    .sort((a, b) => a.t - b.t)[0];
  function startEdit(key: Property) {
    setEdit(key);
    setValue(person[key] || "");
    setError("");
    requestAnimationFrame(() => {
      const input = details.current?.querySelector<HTMLInputElement>("input");
      input?.focus();
      input?.select();
    });
  }
  function save(key: Property, label: string) {
    if ((key === "first" || key === "last") && !value.trim()) {
      setError("A " + key + " name, please.");
      return;
    }
    if (key === "phone" && value.replace(/\D/g, "").length < 7) {
      setError("A phone number has at least 7 digits.");
      return;
    }
    if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
      setError("That doesn’t look like an email address.");
      return;
    }
    update((d) => {
      const c = d.contacts.find((x) => x.id === person.id);
      if (c && c[key] !== value.trim()) {
        c[key] = value.trim();
        d.log.unshift({
          id: "l" + ++d.seq,
          kind: "contact",
          title: "Updated " + fullName(c),
          contact: c.id,
          t: demoNow(),
          who: d.me,
        });
      }
    });
    setEdit(null);
    toast(label + " saved");
  }
  function saveNote() {
    if (note.trim().length < 2) {
      setError("Write a few words first.");
      return;
    }
    update((d) => {
      d.log.unshift({
        id: "l" + ++d.seq,
        kind: "note",
        title: "Note on " + name,
        body: note.trim(),
        t: demoNow(),
        who: d.me,
        contact: person.id,
      });
    });
    toast("Note added to Activity");
    setPop(null);
    setNote("");
  }
  const nextDate = !next
    ? ""
    : next.t < today + dayMs
      ? "today"
      : next.t < today + 2 * dayMs
        ? "tomorrow"
        : shortDate(next.t);
  const activity = () => go("activity?who=" + person.id);
  function toggleStatus() {
    update((d) => {
      const found = d.contacts.find((c) => c.id === person.id);
      if (!found) return;
      found.status = found.status === "customer" ? "prospect" : "customer";
      d.log.unshift({
        id: "l" + ++d.seq,
        kind: "contact",
        title: "Updated " + fullName(found),
        contact: found.id,
        t: demoNow(),
        who: d.me,
      });
    });
    toast("Status changed");
  }
  return (
    <aside className="s-profile-side">
      <section className="card s-tinted s-person">
        <div className="s-person-bar">
          <MarkStar kind="contacts" id={person.id} name={name} />
          <IconButton
            icon="share"
            label="Copy link to this profile"
            small
            onClick={() => {
              void navigator.clipboard
                .writeText(location.origin + "/clivo/contacts/profile/" + person.id)
                .then(() => toast("Link copied"))
                .catch(() => toast("Copy the profile URL from the address bar"));
            }}
          />
          <i className="s-flex-spacer" />
          <Menu
            title="this person"
            items={[
              {
                label: "Open company",
                icon: "building",
                run: () => open("account", person.account),
              },
              { label: "Activity", icon: "userAlert", run: activity },
              {
                label: person.status === "customer" ? "Mark as prospect" : "Mark as customer",
                icon: "award",
                run: toggleStatus,
              },
            ]}
          />
          <IconButton
            label="Open company"
            icon="arrowUR"
            onClick={() => open("account", person.account)}
          />
        </div>
        <div className="s-person-photo">
          <Avatar name={name} src={person.photo} size={124} />
        </div>
        <h2>{name}</h2>
        <p>
          {person.title}, {companyName(data, person.account)}
        </p>
        <div className="s-person-actions">
          <IconButton icon="edit" label="Edit details" onClick={() => startEdit("first")} />
          <IconButton
            icon="mail"
            label={"Email " + person.first}
            onClick={() => open("compose", undefined, { contact: person.id })}
          />
          <IconButton
            icon="phone"
            label={"Log a call with " + person.first}
            onClick={() => open("new-call", undefined, { contact: person.id })}
          />
          <IconButton
            icon="plus"
            label="New deal"
            onClick={() =>
              open("new-deal", undefined, { contact: person.id, account: person.account })
            }
          />
          <IconButton
            icon="calendar"
            label="Schedule"
            onClick={() => open("new-task", undefined, { contact: person.id })}
          />
          <IconButton
            icon="note"
            label="Add a note"
            onClick={(el) => {
              setNote("");
              setError("");
              setPop({ kind: "note", anchor: el });
            }}
          />
        </div>
        <div className="s-person-meta">
          <div>
            <small>Health</small>
            <Health value={health(data, person.account)} />
          </div>
          <div>
            <small>Owner</small>
            <Owner id={person.owner} />
          </div>
        </div>
        {next && (
          <button type="button" className="s-person-next" onClick={() => go("calendar")}>
            <span className={"s-kind tone-" + (taskKinds[next.kind]?.color ?? "plain")}>
              <Icon name={taskKinds[next.kind]?.icon ?? "calendar"} size={15} />
            </span>
            <span>
              <small>
                Next up · {nextDate}, {clock(next.t)}
              </small>
              <b>{next.title}</b>
            </span>
            <Icon name="chevR" size={14} />
          </button>
        )}
      </section>
      <section className="card s-tinted" ref={details}>
        <SectionTitle title="Detailed information">
          <IconButton icon="edit" label="Edit details" onClick={() => startEdit("first")} />
          <IconButton
            icon="arrowUR"
            label="Open the directory"
            onClick={() => go("contacts/directory")}
          />
        </SectionTitle>
        {fields.map(([key, label, icon]) => (
          <div className="s-detail-row" key={key}>
            <Icon name={icon} size={16} />
            <div>
              <small>{label}</small>
              {edit === key ? (
                <>
                  <input
                    aria-label={label}
                    value={value}
                    type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
                    aria-invalid={!!error}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") save(key, label);
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        setEdit(null);
                      }
                    }}
                  />
                  {error && (
                    <small role="alert" className="s-error">
                      {error}
                    </small>
                  )}
                </>
              ) : (
                <b>{person[key] || "—"}</b>
              )}
            </div>
            {edit === key ? (
              <>
                <IconButton
                  label={"Save " + label}
                  icon="check"
                  small
                  onClick={() => save(key, label)}
                />
                <IconButton label="Cancel" icon="close" small onClick={() => setEdit(null)} />
              </>
            ) : (
              <IconButton label={"Edit " + label} icon="edit" onClick={() => startEdit(key)} />
            )}
          </div>
        ))}
        <div className="s-detail-row">
          <Icon name="link" size={16} />
          <div>
            <small>Sources</small>
            <span className="s-sources">
              {person.sources.map((s) => (
                <span key={s} title={sources[s]?.name ?? s}>
                  <Icon name={sources[s]?.icon ?? "link"} size={13} />
                </span>
              ))}
            </span>
          </div>
          <IconButton
            label="Where they came from"
            icon="link"
            onClick={(el) => setPop({ kind: "sources", anchor: el })}
          />
        </div>
        <div className="s-detail-row">
          <Icon name="calendar" size={16} />
          <div>
            <small>Last contacted</small>
            <b>
              {new Date(person.seen).toLocaleDateString("en-US", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}{" "}
              at {clock(person.seen).toLowerCase()}
            </b>
          </div>
          <IconButton label="See the activity" icon="arrowUR" onClick={activity} />
        </div>
        {person.note && (
          <p className="s-contact-note">
            <Icon name="note" size={15} />
            {person.note}
          </p>
        )}
      </section>
      {pop && (
        <Popover
          label={pop.kind === "note" ? "Add a note" : "Sources"}
          anchor={pop.anchor}
          close={() => setPop(null)}
        >
          {pop.kind === "note" ? (
            <form
              className="s-note-form"
              onSubmit={(e) => {
                e.preventDefault();
                saveNote();
              }}
            >
              <label>
                Note
                <textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              {error && (
                <small role="alert" className="s-error">
                  {error}
                </small>
              )}
              <button type="submit" className="btn btn--primary">
                Save note
              </button>
            </form>
          ) : (
            <div className="s-source-list">
              <b>Where {person.first} came from</b>
              {person.sources.map((s) => (
                <p key={s}>
                  <Icon name={sources[s]?.icon ?? "link"} size={16} />
                  {sources[s]?.name ?? s}
                </p>
              ))}
            </div>
          )}
        </Popover>
      )}
    </aside>
  );
}
