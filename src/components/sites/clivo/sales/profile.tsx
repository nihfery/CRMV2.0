"use client";

import { useRef, useState } from "react";
import { useCRM } from "../crm";
import { Icon } from "../ui";
import {
  cash,
  clock,
  companyName,
  dayMs,
  downloadRows,
  fullName,
  isOpen,
  openStates,
  productOf,
  setTaskDone,
  shortDate,
  stageOf,
  sum,
  taskKinds,
  today,
  weighted,
  type Contact,
  type Task,
} from "./model";
import {
  Action,
  DealTile,
  Empty,
  IconButton,
  Menu,
  NumberReveal,
  Popover,
  SectionTitle,
  TeamFaces,
} from "./parts";
import { ProfilePerson } from "./profile-person";

export function ContactProfile({ person }: { person: Contact }) {
  return (
    <div className="s-profile">
      <div className="s-profile-main">
        <DealHistory person={person} />
        <div className="s-profile-pair">
          <Schedule person={person} />
          <Funnel person={person} />
        </div>
      </div>
      <ProfilePerson person={person} />
    </div>
  );
}

function DealHistory({ person }: { person: Contact }) {
  const { data, go, open } = useCRM();
  const track = useRef<HTMLDivElement>(null);
  const deals = data.deals
    .filter((d) => d.account === person.account)
    .sort(
      (a, b) =>
        Number(b.contact === person.id) - Number(a.contact === person.id) || b.created - a.created,
    )
    .slice(0, 10);
  const scroll = (direction: number) =>
    track.current?.scrollBy({
      left: (track.current.firstElementChild?.clientWidth ?? 240) * direction + 10 * direction,
      behavior: "smooth",
    });
  const add = () => open("new-deal", undefined, { account: person.account, contact: person.id });
  return (
    <section className="card s-history">
      <SectionTitle title="Deal history">
        <Menu
          title="Deal history"
          items={[
            { label: "New deal", icon: "plus", run: add },
            { label: "Scroll back", icon: "chevL", run: () => scroll(-1) },
            { label: "Scroll on", icon: "chevR", run: () => scroll(1) },
            {
              label: "Export as CSV",
              icon: "download",
              run: () =>
                downloadRows(
                  person.first + "-deals",
                  ["Deal", "Product", "Stage", "Value", "Opened"],
                  deals.map((d) => [
                    d.name,
                    productOf(d.product).name,
                    stageOf(d.stage).name,
                    d.value,
                    shortDate(d.created, true),
                  ]),
                ),
            },
          ]}
        />
        <IconButton
          icon="arrowUR"
          label="Open the pipeline"
          onClick={() => go("pipeline/list?account=" + person.account)}
        />
      </SectionTitle>
      {deals.length ? (
        <div
          ref={track}
          className="s-deal-track"
          role="region"
          aria-label={companyName(data, person.account) + " deals"}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              scroll(e.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          {deals.map((d) => (
            <DealTile key={d.id} deal={d} menu />
          ))}
          <button className="s-deal-tile s-new-tile" type="button" onClick={add}>
            <Icon name="plus" size={22} />
            <b>New deal</b>
            <small>for {companyName(data, person.account)}</small>
          </button>
        </div>
      ) : (
        <Empty
          icon="funnel"
          title="No deals yet"
          detail={"Start the first one for " + companyName(data, person.account) + "."}
        >
          <Action primary onClick={add}>
            New deal
          </Action>
        </Empty>
      )}
    </section>
  );
}

function Schedule({ person }: { person: Contact }) {
  const { data, go, open, update } = useCRM();
  const [month, setMonth] = useState(new Date(2026, 11, 1));
  const [direction, setDirection] = useState(0);
  const [dayPopup, setDayPopup] = useState<{ day: number; anchor: HTMLElement } | null>(null);
  const first = (month.getDay() + 6) % 7;
  const numDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const contacts = new Set(
    data.contacts.filter((c) => c.account === person.account).map((c) => c.id),
  );
  const tasks = data.tasks
    .filter((t) => t.contact && contacts.has(t.contact))
    .sort((a, b) => a.t - b.t);
  const inDay = (t: number) => tasks.filter((item) => item.t >= t && item.t < t + dayMs);
  const move = (by: number) => {
    setDirection(by);
    setDayPopup(null);
    setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  };
  const add = (day?: number) => {
    setDayPopup(null);
    open("new-task", undefined, { contact: person.id, ...(day ? { day: String(day) } : {}) });
  };
  const monthName = month.toLocaleDateString("en-US", { month: "long" });
  function check(task: Task) {
    update((d) => setTaskDone(d, task.id));
  }
  return (
    <section className="card s-calendar">
      <SectionTitle title="Tasks schedule">
        <Menu
          title="Tasks schedule"
          items={[
            { label: "Schedule something", icon: "plus", run: () => add() },
            {
              label: "Back to this month",
              icon: "calendar",
              run: () => setMonth(new Date(2026, 11, 1)),
            },
            { label: "Agenda", icon: "list", run: () => go("calendar/agenda") },
          ]}
        />
        <IconButton icon="arrowUR" label="Open the calendar" onClick={() => go("calendar")} />
      </SectionTitle>
      <div className="s-cal-bar">
        <IconButton icon="back" label="Previous month" onClick={() => move(-1)} />
        <IconButton icon="arrowR" label="Next month" onClick={() => move(1)} />
        <b aria-live="polite">{monthName}</b>
        <IconButton icon="expand" label="Open the calendar" onClick={() => go("calendar")} />
      </div>
      <div className="s-weekdays" aria-hidden="true">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div
        className={
          "s-days" + (direction > 0 ? " next-month" : direction < 0 ? " previous-month" : "")
        }
        role="grid"
        aria-label={monthName + " " + month.getFullYear() + " for " + fullName(person)}
        key={month.getTime()}
      >
        {Array.from({ length: Math.ceil((first + numDays) / 7) * 7 }, (_, i) => {
          const number = i - first + 1;
          if (number < 1 || number > numDays) return <span key={i} />;
          const d = new Date(month.getFullYear(), month.getMonth(), number).getTime(),
            events = inDay(d);
          const kind = events.length ? (taskKinds[events[0].kind]?.color ?? "plain") : "";
          const label =
            new Date(d).toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            }) +
            ", " +
            (events.map((t) => t.title).join(", ") || "nothing booked");
          return (
            <button
              type="button"
              key={i}
              className={"s-cal-day tone-" + kind + (d === today ? " today" : "")}
              style={
                direction
                  ? { animationDelay: 8 * (direction > 0 ? number - 1 : numDays - number) + "ms" }
                  : undefined
              }
              aria-label={label}
              onClick={(e) =>
                events.length ? setDayPopup({ day: d, anchor: e.currentTarget }) : add(d)
              }
            >
              {events.length > 0 && (
                <TeamFaces ids={[...new Set(events.flatMap((t) => t.team))]} size={18} limit={2} />
              )}
              <b>{number}</b>
            </button>
          );
        })}
      </div>
      {dayPopup && (
        <Popover
          anchor={dayPopup.anchor}
          label={shortDate(dayPopup.day)}
          close={() => setDayPopup(null)}
        >
          <div className="s-day-pop">
            <strong>{shortDate(dayPopup.day, true)}</strong>
            <small>{inDay(dayPopup.day).length} booked</small>
            <ul className="s-list">
              {inDay(dayPopup.day).map((t) => (
                <li key={t.id}>
                  <Icon name={taskKinds[t.kind]?.icon ?? "calendar"} size={18} />
                  <span className="s-cell-text">
                    <b>{t.title}</b>
                    <small>
                      {clock(t.t)} · {t.mins} min
                    </small>
                  </span>
                  <button
                    type="button"
                    className={"s-tick" + (t.done ? " on" : "")}
                    aria-label={"Done: " + t.title}
                    onClick={() => check(t)}
                  >
                    {t.done && <Icon name="check" size={14} />}
                  </button>
                </li>
              ))}
            </ul>
            <Action icon="plus" onClick={() => add(dayPopup.day)}>
              Book another
            </Action>
          </div>
        </Popover>
      )}
    </section>
  );
}

function Funnel({ person }: { person: Contact }) {
  const { data, query, replaceQuery, go, open } = useCRM();
  const isWeighted = query.get("funnel") !== "total";
  const deals = data.deals.filter((d) => d.account === person.account && isOpen(d));
  const stages = openStates.map((s) => ({ ...s, deals: deals.filter((d) => d.stage === s.id) }));
  const total = (rows: typeof deals) =>
    isWeighted ? rows.reduce((n, d) => n + weighted(d), 0) : sum(rows);
  const toPipe = () => go("pipeline?account=" + person.account);
  return (
    <section className="card">
      <SectionTitle title="Stage funnel">
        <Menu
          title="Stage funnel"
          items={[
            {
              label: "New deal",
              icon: "plus",
              run: () =>
                open("new-deal", undefined, { account: person.account, contact: person.id }),
            },
            { label: "Open company", icon: "building", run: () => open("account", person.account) },
            { label: "Pipeline board", icon: "funnel", run: () => go("pipeline") },
          ]}
        />
        <IconButton label="Open the pipeline" icon="arrowUR" onClick={toPipe} />
      </SectionTitle>
      <div className="s-funnel-total">
        <div>
          <b>
            <NumberReveal value={total(deals)} format={cash} />
          </b>
          <small>{isWeighted ? "Weighted" : "Total"} in pipeline</small>
        </div>
        <div className="s-switch" role="group" aria-label="Funnel value">
          {["weighted", "total"].map((s) => (
            <button
              type="button"
              key={s}
              aria-pressed={s === (isWeighted ? "weighted" : "total")}
              onClick={() => replaceQuery({ funnel: s === "weighted" ? null : s })}
            >
              {s === "weighted" ? "Weighted" : "Total"}
            </button>
          ))}
        </div>
      </div>
      <div className="s-funnel-rows" key={String(isWeighted)}>
        {stages.map((stage, i) => (
          <div key={stage.id} style={{ width: 100 - 11 * i + "%", animationDelay: i * 50 + "ms" }}>
            <span className="s-cell-text">
              <small>
                {stage.name} · {stage.deals.length}
              </small>
              <b>
                <NumberReveal value={total(stage.deals)} format={cash} duration={900} />
              </b>
            </span>
            <IconButton
              icon="expand"
              small
              label={"Open " + stage.name + " deals"}
              onClick={() => go("pipeline/list?stage=" + stage.id + "&account=" + person.account)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
