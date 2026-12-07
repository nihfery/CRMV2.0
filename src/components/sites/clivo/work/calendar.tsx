"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCRM, type CRMData } from "../crm";
import { Dialog, Icon, PageHeader, Tabs } from "../ui";
import {
  accountOf,
  appendActivity,
  CardHeading,
  Chip,
  clock,
  ContactSelect,
  dayMs,
  dayName,
  Empty,
  Field,
  initialTime,
  midnight,
  nameOf,
  now,
  personOf,
  PersonAvatar,
  Segment,
  stamp,
  taskKinds,
  type Task,
  TinyButton,
  today,
  useMedia,
  useWorkQuery,
} from "./common";

const hours = Array.from({ length: 12 }, (_, i) => i + 7);
const monday = today - ((new Date(today).getDay() + 6) % 7) * dayMs;
const kindColors: Record<string, number> = {
  meeting: 0,
  visit: 2,
  call: 4,
  email: 1,
  todo: 3,
};
const options = Object.fromEntries(
  Object.entries(taskKinds).map(([k, v]) => [k, k === "email" ? "Email" : v.label]),
);
function dateValue(t: number) {
  const d = new Date(t);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function KindBadge({ kind }: { kind: string }) {
  return (
    <span className="wk-kind" data-color={kindColors[kind]}>
      <Icon name={taskKinds[kind]?.icon ?? "check"} size={16} />
    </span>
  );
}
function Faces({ data, ids }: { data: CRMData; ids: string[] }) {
  return (
    <span className="wk-faces">
      {ids.slice(0, 3).map((id) => (
        <PersonAvatar key={id} data={data} id={id} size={24} />
      ))}
    </span>
  );
}
function toggleTask(data: CRMData, id: string) {
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  if (task.done)
    appendActivity(data, "task", "Done: " + task.title, undefined, task.contact, task.deal);
}
export function CalendarPage() {
  const { data, sub, open } = useCRM();
  const remain = data.tasks.filter(
    (t) => !t.done && t.t >= today && t.t < monday + 7 * dayMs,
  ).length;
  const active = sub === "agenda" ? "Agenda" : "Week";
  return (
    <div className="page work-page">
      <PageHeader
        title="Calendar"
        description={`${remain} ${remain === 1 ? "thing" : "things"} still to do this week.`}
      >
        <button className="btn btn--primary" onClick={() => open("new-task")}>
          <Icon name="plus" />
          Schedule
        </button>
      </PageHeader>
      <Tabs
        items={[
          { label: "Week", href: "/clivo/calendar/week" },
          { label: "Agenda", href: "/clivo/calendar/agenda" },
        ]}
        active={active}
      />
      {active === "Agenda" ? <Agenda /> : <WeekCalendar />}
    </div>
  );
}
function positions(items: Task[]) {
  const packs: Task[][] = [];
  const bounds = new Map<string, [number, number]>();
  for (const item of [...items].sort((a, b) => a.t - b.t)) {
    const pack = packs.find((group) =>
      group.some((x) => item.t < x.t + x.mins * 60000 && x.t < item.t + item.mins * 60000),
    );
    if (pack) pack.push(item);
    else packs.push([item]);
  }
  for (const group of packs) group.forEach((item, i) => bounds.set(item.id, [i, group.length]));
  return bounds;
}
function WeekCalendar() {
  const { data, open } = useCRM();
  const { query, set } = useWorkQuery();
  const week = Number(query.get("w")) || 0;
  const start = monday + week * 7 * dayMs;
  const days = Array.from({ length: 7 }, (_, i) => start + i * dayMs);
  const defaultDay = Math.max(0, days.indexOf(today));
  const chosen = Math.min(6, Math.max(0, Number(query.get("d") ?? defaultDay) || 0));
  const mobile = useMedia("(max-width: 760px)");
  const cols = mobile ? [days[chosen]] : days;
  const weekTasks = data.tasks.filter((t) => t.t >= start && t.t < start + 7 * dayMs);
  const next = data.tasks
    .filter((t) => !t.done && t.t >= now())
    .toSorted((a, b) => a.t - b.t)
    .slice(0, 4);
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (grid.current) grid.current.scrollTop = Math.max(0, (new Date(now()).getHours() - 8.5) * 52);
  }, [mobile, week, chosen]);
  const offset = (time: number) =>
    (new Date(time).getHours() - 7 + new Date(time).getMinutes() / 60) * 52;
  return (
    <div className="wk-calendar">
      <section className="card wk-week-card">
        <div className="wk-weekbar">
          <TinyButton
            icon="back"
            label="Previous week"
            onClick={() => set({ w: week === 1 ? undefined : String(week - 1) })}
          />
          <button
            className="btn btn--sm"
            disabled={!week}
            onClick={() => set({ w: undefined, d: undefined })}
          >
            Today
          </button>
          <TinyButton
            icon="arrowR"
            label="Next week"
            onClick={() => set({ w: week === -1 ? undefined : String(week + 1) })}
          />
          <b>
            {stamp(start)} –{" "}
            {stamp(days[6], {
              month: "short",
              day: "numeric",
              year: new Date(start).getFullYear() !== 2026 ? "numeric" : undefined,
            })}
          </b>
          <small>
            {weekTasks.length} {weekTasks.length === 1 ? "booking" : "bookings"}
          </small>
        </div>
        <div className="wk-daystrip" role="tablist" aria-label="Day">
          {days.map((d, i) => (
            <button
              role="tab"
              key={d}
              aria-selected={chosen === i}
              className={d === today ? "today" : ""}
              onClick={() => set({ d: i === defaultDay ? undefined : String(i) })}
            >
              <small>{stamp(d, { weekday: "short" })}</small>
              <b>{new Date(d).getDate()}</b>
              {weekTasks.some((t) => midnight(t.t) === d) && <i />}
            </button>
          ))}
        </div>
        <div className="wk-week-scroll" ref={grid}>
          <div
            className="wk-weekgrid"
            style={{
              gridTemplateColumns: `52px repeat(${cols.length}, minmax(0, 1fr))`,
            }}
          >
            {!mobile && (
              <>
                <span className="wk-dayhead" />
                {cols.map((d) => (
                  <div key={d} className={"wk-dayhead" + (d === today ? " today" : "")}>
                    <small>{stamp(d, { weekday: "short" })}</small>
                    <b>{new Date(d).getDate()}</b>
                  </div>
                ))}
              </>
            )}
            <div className="wk-hours">
              {hours.map((h, i) => (
                <small key={h} style={{ top: i * 52 }}>
                  {h % 12 || 12} {h < 12 ? "AM" : "PM"}
                </small>
              ))}
            </div>
            {cols.map((d) => {
              const tasks = weekTasks.filter((t) => midnight(t.t) === d),
                spots = positions(tasks);
              return (
                <div className={"wk-daycol" + (d === today ? " today" : "")} key={d}>
                  {hours.map((h, i) => (
                    <button
                      key={h}
                      className="wk-slot"
                      aria-label={`Book ${stamp(d, { weekday: "short", month: "short", day: "numeric" })} at ${h}:00`}
                      style={{ top: i * 52 }}
                      onClick={() =>
                        open("new-task", undefined, {
                          day: dateValue(d),
                          time: String(h).padStart(2, "0") + ":00",
                        })
                      }
                    />
                  ))}
                  {tasks.map((t) => {
                    const [n, total] = spots.get(t.id)!;
                    const height = Math.max(30, (t.mins / 60) * 52 - 3);
                    const person = personOf(data, t.contact);
                    return (
                      <button
                        key={t.id}
                        className={
                          "wk-event tone-" + taskKinds[t.kind]?.tone + (t.done ? " finished" : "")
                        }
                        onClick={() => open("task", t.id)}
                        aria-label={`${t.title}, ${clock(t.t)}, ${t.mins} minutes${person ? ", with " + nameOf(person) : ""}`}
                        style={{
                          top: Math.max(0, offset(t.t)),
                          height,
                          left: `calc(${(100 * n) / total}% + 3px)`,
                          width: `calc(${100 / total}% - 6px)`,
                        }}
                      >
                        <b>{t.title}</b>
                        {height >= 46 && (
                          <small>
                            {clock(t.t)}
                            {person && " · " + person.first}
                          </small>
                        )}
                        {height >= 70 && <Faces ids={t.team} data={data} />}
                      </button>
                    );
                  })}
                  {d === today && (
                    <i className="wk-time-line" style={{ top: offset(initialTime) }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <aside className="wk-cal-side">
        <section className="card">
          <CardHeading title="This week" meta={weekTasks.length} />
          {Object.entries(taskKinds).map(([k, v]) => (
            <div key={k} className="wk-minirow">
              <KindBadge kind={k} />
              <b>{v.label}</b>
              <b>{weekTasks.filter((t) => t.kind === k).length}</b>
            </div>
          ))}
        </section>
        <section className="card wk-tinted">
          <CardHeading title="Next up" />
          {next.length ? (
            next.map((t) => (
              <button
                className="wk-minirow wk-upnext"
                key={t.id}
                onClick={() => open("task", t.id)}
              >
                <i className={"wk-dot tone-" + taskKinds[t.kind]?.tone} />
                <span className="wk-persontext">
                  <b>{t.title}</b>
                  <small>
                    {dayName(t.t)}, {clock(t.t)}
                  </small>
                </span>
              </button>
            ))
          ) : (
            <p>Nothing booked.</p>
          )}
        </section>
      </aside>
    </div>
  );
}
function Agenda() {
  const { data, open, update } = useCRM();
  const { query, set } = useWorkQuery();
  const kind = query.get("kind") ?? "all",
    past = query.get("past") === "1";
  const days = new Map<number, Task[]>();
  data.tasks
    .filter((t) => (past || t.t >= today) && (kind === "all" || t.kind === kind))
    .toSorted((a, b) => a.t - b.t)
    .forEach((t) => {
      const d = midnight(t.t);
      if (!days.has(d)) days.set(d, []);
      days.get(d)!.push(t);
    });
  return (
    <section className="card wk-agenda">
      <div className="wk-toolbar">
        <div className="wk-chips" role="group" aria-label="Kind">
          <Chip
            label="Everything"
            active={kind === "all"}
            onClick={() => set({ kind: undefined })}
          />
          {Object.entries(taskKinds).map(([k, v]) => (
            <Chip
              key={k}
              label={v.label}
              icon={v.icon}
              active={kind === k}
              onClick={() => set({ kind: k })}
            />
          ))}
        </div>
        <label className="wk-switch-label">
          <button
            className="wk-switch"
            role="switch"
            aria-label="Show past"
            aria-checked={past}
            onClick={() => set({ past: past ? undefined : "1" })}
          />
          Show past
        </label>
      </div>
      {Array.from(days).map(([d, items]) => (
        <div className="wk-ag-day" key={d}>
          <h3>
            {dayName(d)}
            {midnight(d) >= today - dayMs && midnight(d) <= today + dayMs && (
              <small>{stamp(d, { weekday: "short", month: "short", day: "numeric" })}</small>
            )}
          </h3>
          {items.map((t) => {
            const c = personOf(data, t.contact);
            return (
              <div className={"wk-ag-row" + (t.done ? " finished" : "")} key={t.id}>
                <span>{clock(t.t)}</span>
                <KindBadge kind={t.kind} />
                <button className="wk-persontext" onClick={() => open("task", t.id)}>
                  <b>{t.title}</b>
                  <small>
                    {c ? nameOf(c) + " · " + accountOf(data, c.account) : taskKinds[t.kind]?.label}
                    {t.where && " · " + t.where}
                  </small>
                </button>
                <Faces data={data} ids={t.team} />
                <button
                  className="wk-checkbox"
                  role="checkbox"
                  aria-checked={t.done}
                  aria-label={"Done: " + t.title}
                  onClick={() => update((draft) => toggleTask(draft, t.id))}
                >
                  <Icon name="check" size={15} />
                </button>
              </div>
            );
          })}
        </div>
      ))}
      {!days.size && (
        <Empty
          icon="calendar"
          title="Nothing here"
          body={
            kind === "all"
              ? "Your days are clear. Book a visit or a call."
              : `No ${taskKinds[kind]?.label.toLowerCase() ?? "booking"}s ahead.`
          }
          action={kind === "all" ? "Schedule" : "Show everything"}
          onClick={() => (kind === "all" ? open("new-task") : set({ kind: undefined }))}
        />
      )}
    </section>
  );
}

export function TaskDialog() {
  const { data, dialog, close, open, go, update, toast } = useCRM();
  const [confirm, setConfirm] = useState(false);
  const t = data.tasks.find((x) => x.id === dialog?.id);
  if (!t) return null;
  const c = personOf(data, t.contact),
    owner = data.team.find((p) => p.id === t.owner),
    deal = data.deals.find((d) => d.id === t.deal);
  const remove = () => {
    const at = data.tasks.findIndex((x) => x.id === t.id);
    update((d) => {
      d.tasks = d.tasks.filter((x) => x.id !== t.id);
    });
    close();
    toast("Deleted", () =>
      update((d) => {
        d.tasks.splice(at, 0, t);
      }),
    );
  };
  if (confirm)
    return (
      <Dialog title={`Delete “${t.title}”?`} onClose={() => setConfirm(false)}>
        <p>It leaves the calendar and the person’s profile.</p>
        <div className="wk-foot">
          <button className="btn" onClick={() => setConfirm(false)}>
            Cancel
          </button>
          <button className="btn btn--primary" onClick={remove}>
            Delete
          </button>
        </div>
      </Dialog>
    );
  return (
    <Dialog
      drawer
      title={t.title}
      description={`${taskKinds[t.kind]?.label} · ${stamp(t.t, { weekday: "long", month: "long", day: "numeric" })}`}
      footer={
        <>
          <button className="btn btn--ghost wk-danger" onClick={() => setConfirm(true)}>
            <Icon name="trash" />
            Delete
          </button>
          <span className="wk-grow" />
          {c && (
            <button
              className="btn btn--primary"
              onClick={() => {
                update((d) => {
                  d.focus = c.id;
                });
                close();
                go("/clivo/contacts/profile/" + c.id);
              }}
            >
              Open contact
            </button>
          )}
        </>
      }
    >
      <div className="wk-taskhero">
        <KindBadge kind={t.kind} />
        <b>
          {clock(t.t)} – {clock(t.t + t.mins * 60000)}
        </b>
        <small>{t.mins} min</small>
      </div>
      <div className="wk-kv">
        <span>Done</span>
        <b>
          <button
            className="wk-switch"
            role="switch"
            aria-label="Done"
            aria-checked={t.done}
            onClick={() => {
              update((d) => toggleTask(d, t.id));
              toast(t.done ? "Marked as not done" : "Ticked off");
            }}
          />
          {t.done ? "Ticked off" : "Still to do"}
        </b>
      </div>
      <div className="wk-kv">
        <span>With</span>
        <b>{c ? `${nameOf(c)} · ${accountOf(data, c.account)}` : "—"}</b>
      </div>
      {t.where && (
        <div className="wk-kv">
          <span>Where</span>
          <b>{t.where}</b>
        </div>
      )}
      <div className="wk-kv">
        <span>Owner</span>
        <b>{owner?.name}</b>
      </div>
      {deal && (
        <div className="wk-kv">
          <span>Deal</span>
          <button className="wk-focus-link" onClick={() => open("deal", deal.id)}>
            {deal.name}
          </button>
        </div>
      )}
      <h3 className="wk-overline">Going</h3>
      {t.team.map((id) => (
        <div className="wk-minirow" key={id}>
          <PersonAvatar data={data} id={id} size={28} />
          <div className="wk-persontext">
            <b>{data.team.find((p) => p.id === id)?.name}</b>
            <small>{data.team.find((p) => p.id === id)?.role}</small>
          </div>
        </div>
      ))}
    </Dialog>
  );
}
export function ScheduleDialog() {
  const { data, dialog, update, toast, close } = useCRM();
  const old = dialog?.kind === "edit-task" ? data.tasks.find((x) => x.id === dialog.id) : undefined;
  const params = dialog?.params,
    raw = params?.day,
    base =
      old?.t ??
      (raw && /^\d{4}-\d{2}-\d{2}/.test(raw)
        ? new Date(raw.slice(0, 10) + "T12:00:00").getTime()
        : Number(raw) || today + dayMs);
  const [kind, setKind] = useState(old?.kind ?? params?.kind ?? "meeting"),
    [title, setTitle] = useState(old?.title ?? "");
  const [date, setDate] = useState(dateValue(base)),
    [time, setTime] = useState(
      params?.time ??
        (old
          ? `${String(new Date(old.t).getHours()).padStart(2, "0")}:${String(new Date(old.t).getMinutes()).padStart(2, "0")}`
          : "10:00"),
    );
  const [contact, setContact] = useState(old?.contact ?? params?.contact ?? dialog?.id ?? ""),
    [mins, setMins] = useState(old?.mins ?? 30),
    [where, setWhere] = useState(old?.where ?? ""),
    [error, setError] = useState("");
  function save(e: FormEvent) {
    e.preventDefault();
    const at = new Date(date + "T" + time).getTime();
    if (title.trim().length < 2) {
      setError("What is it? A few words.");
      return;
    }
    if (!Number.isFinite(at)) {
      setError("Pick a day and time.");
      return;
    }
    update((d) => {
      const fields = {
        title: title.trim(),
        kind,
        t: at,
        mins,
        contact: contact || undefined,
        deal: params?.deal ?? old?.deal,
        where: kind === "visit" || kind === "meeting" ? where.trim() : "",
      };
      if (old) {
        const x = d.tasks.find((t) => t.id === old.id);
        if (x) Object.assign(x, fields);
      } else {
        d.tasks.push({
          ...fields,
          id: `t${++d.seq}`,
          owner: d.me,
          team: [d.me],
          done: false,
        });
        appendActivity(
          d,
          "task",
          "Scheduled: " + fields.title,
          contact ? nameOf(personOf(d, contact)) : undefined,
          contact,
          fields.deal,
        );
      }
    });
    close();
    toast(`${taskKinds[kind]?.label} set for ${stamp(at)}, ${clock(at)}`);
  }
  return (
    <Dialog
      title={old ? "Edit booking" : "Schedule"}
      description="It lands on the calendar and the person’s profile."
      wide
    >
      <form className="wk-form" onSubmit={save}>
        <Segment
          label="Kind"
          icons={Object.fromEntries(Object.entries(taskKinds).map(([k, kind]) => [k, kind.icon]))}
          value={kind}
          onChange={setKind}
          options={options}
        />
        <Field label="What" error={error}>
          <input
            autoFocus
            className="wk-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Proposal walkthrough"
          />
        </Field>
        <div className="wk-formgrid">
          <Field label="Day">
            <input
              className="wk-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="Time">
            <input
              className="wk-input"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </Field>
          <Field label="With">
            <ContactSelect label="With" value={contact} onChange={setContact} allowNone />
          </Field>
          <Field label="Length">
            <select
              className="wk-input"
              value={mins}
              onChange={(e) => setMins(Number(e.target.value))}
            >
              {[15, 30, 45, 60, 90, 120].map((m) => (
                <option value={m} key={m}>
                  {m} min
                </option>
              ))}
            </select>
          </Field>
          {(kind === "visit" || kind === "meeting") && (
            <Field label="Where">
              <input
                className="wk-input"
                value={where}
                onChange={(e) => setWhere(e.target.value)}
                placeholder={kind === "visit" ? "Site address" : "Video call"}
              />
            </Field>
          )}
        </div>
        <div className="wk-foot">
          <button type="button" className="btn btn--ghost" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            <Icon name="calendar" />
            {old ? "Save" : "Schedule"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
