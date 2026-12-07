"use client";

import { useState, type FormEvent } from "react";
import { useCRM } from "../crm";
import { Icon, PageHeader, RouteLink } from "../ui";
import {
  type Activity,
  appendActivity,
  CardHeading,
  Chip,
  clock,
  ContactSelect,
  dayMs,
  dayName,
  Empty,
  Field,
  midnight,
  nameOf,
  personOf,
  PersonAvatar,
  SearchField,
  today,
  useWorkQuery,
} from "./common";

const kinds: Record<string, { name: string; icon: string; color: number }> = {
  call: { name: "Calls", icon: "phone", color: 4 },
  email: { name: "Emails", icon: "mail", color: 1 },
  deal: { name: "Deals", icon: "funnel", color: 0 },
  task: { name: "Tasks", icon: "check", color: 3 },
  note: { name: "Notes", icon: "note", color: 2 },
  contact: { name: "Contacts", icon: "user", color: 5 },
  invoice: { name: "Invoices", icon: "receipt", color: 2 },
  project: { name: "Installs", icon: "solar", color: 0 },
  campaign: { name: "Campaigns", icon: "send", color: 1 },
};
function ActivityItem({ event }: { event: Activity }) {
  const { data, open, update } = useCRM(),
    style = kinds[event.kind] ?? kinds.note,
    c = personOf(data, event.contact),
    user = data.team.find((t) => t.id === event.who);
  return (
    <li className="wk-activity-item">
      <span className="wk-kind" data-color={style.color}>
        <Icon name={style.icon} size={16} />
      </span>
      <div className="wk-activity-body">
        <div>
          {event.deal ? (
            <button onClick={() => open("deal", event.deal)}>{event.title}</button>
          ) : (
            <b>{event.title}</b>
          )}
          <small>{clock(event.t)}</small>
        </div>
        {event.body && <p>{event.body}</p>}
        <footer>
          <span className="wk-inline-person">
            <PersonAvatar data={data} id={event.who} size={22} />
            {user?.name ?? "Someone"}
          </span>
          {c && (
            <RouteLink
              className="wk-focus-link"
              href={"/clivo/contacts/profile/" + c.id}
              onClick={() =>
                update((d) => {
                  d.focus = c.id;
                })
              }
            >
              {nameOf(c)} <Icon name="arrowR" size={14} />
            </RouteLink>
          )}
        </footer>
      </div>
    </li>
  );
}
function NoteForm({ initial }: { initial: string }) {
  const { data, update, toast } = useCRM();
  const [who, setWho] = useState(initial || data.focus),
    [note, setNote] = useState(""),
    [error, setError] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (note.trim().length < 2) {
      setError("Write a few words first.");
      return;
    }
    update((d) =>
      appendActivity(d, "note", "Note on " + nameOf(personOf(d, who)), note.trim(), who),
    );
    setNote("");
    setError("");
    toast("Note added");
  }
  return (
    <section className="card">
      <CardHeading title="Add a note" />
      <form className="wk-form" onSubmit={submit}>
        <Field label="About">
          <ContactSelect label="About" value={who} onChange={setWho} company={false} />
        </Field>
        <Field label="Note" error={error}>
          <textarea
            className="wk-input"
            value={note}
            aria-invalid={!!error}
            placeholder="What should the team know?"
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <button className="btn btn--primary" type="submit">
          <Icon name="note" />
          Add note
        </button>
      </form>
    </section>
  );
}
function Timeline({ events }: { events: Activity[] }) {
  const [limit, setLimit] = useState(16);
  const groups = new Map<number, Activity[]>();
  for (const e of events.slice(0, limit)) {
    const day = midnight(e.t);
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push(e);
  }
  return (
    <>
      <ol className="wk-timeline">
        {Array.from(groups).map(([day, list]) => (
          <li key={day}>
            <h3>{dayName(day)}</h3>
            <ol>
              {list.map((e) => (
                <ActivityItem key={e.id} event={e} />
              ))}
            </ol>
          </li>
        ))}
      </ol>
      {events.length > limit && (
        <button className="btn wk-more" onClick={() => setLimit((n) => n + 16)}>
          Show more <span className="wk-badge">{events.length - limit}</span>
        </button>
      )}
    </>
  );
}
export function ActivityPage() {
  const { data } = useCRM(),
    { query, set } = useWorkQuery();
  const search = query.get("q") ?? "",
    who = query.get("who") ?? "",
    kind = query.get("kind") ?? "all",
    c = personOf(data, who);
  const results = data.log
    .filter(
      (e) =>
        (kind === "all" || e.kind === kind) &&
        (!who || e.contact === who) &&
        `${e.title} ${e.body ?? ""}`.toLowerCase().includes(search.toLowerCase().trim()),
    )
    .toSorted((a, b) => b.t - a.t);
  const counts = Object.entries(kinds)
    .map(([k, style]) => ({
      k,
      ...style,
      count: data.log.filter((e) => e.kind === k && e.t >= today - 6 * dayMs).length,
    }))
    .filter((v) => v.count > 0)
    .sort((a, b) => b.count - a.count);
  const count = counts.reduce((a, b) => a + b.count, 0);
  return (
    <div className="page work-page">
      <PageHeader
        title="Activity"
        description="Every call, email, deal move and note across the team, as it happened."
      />
      <div className="wk-activity">
        <section className="card wk-feed">
          <div className="wk-toolbar">
            <SearchField
              value={search}
              onChange={(q) => set({ q })}
              placeholder="Search activity"
            />
            {c && (
              <button
                className="wk-chip"
                aria-pressed="true"
                onClick={() => set({ who: undefined })}
                aria-label={`Showing ${nameOf(c)} only. Remove`}
              >
                <PersonAvatar data={data} id={c.id} size={22} />
                {nameOf(c)}
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
          <div className="wk-chips wk-kindfilters" role="group" aria-label="Kind">
            <Chip
              label="Everything"
              active={kind === "all"}
              onClick={() => set({ kind: undefined })}
            />
            {Object.entries(kinds).map(([k, v]) => (
              <Chip
                key={k}
                label={v.name}
                icon={v.icon}
                active={kind === k}
                onClick={() => set({ kind: k })}
              />
            ))}
          </div>
          {results.length ? (
            <Timeline key={JSON.stringify([search, who, kind])} events={results} />
          ) : (
            <Empty
              icon="search"
              title="Nothing matches"
              body="Try another kind or fewer words."
              action="Show everything"
              onClick={() => set({ kind: undefined, q: undefined, who: undefined })}
            />
          )}
        </section>
        <aside className="wk-activity-side">
          <section className="card">
            <CardHeading title="This week" meta={`${count} ${count === 1 ? "event" : "events"}`} />
            <div className="wk-summary">
              {counts.map((x) => (
                <button key={x.k} onClick={() => set({ kind: x.k })}>
                  <span>
                    <Icon name={x.icon} size={15} />
                    {x.name}
                  </span>
                  <span className="wk-meter">
                    <i style={{ width: (100 * x.count) / counts[0].count + "%" }} />
                  </span>
                  <b>{x.count}</b>
                </button>
              ))}
              {!counts.length && <small>A quiet week so far.</small>}
            </div>
          </section>
          <NoteForm key={who} initial={who} />
        </aside>
      </div>
    </div>
  );
}
