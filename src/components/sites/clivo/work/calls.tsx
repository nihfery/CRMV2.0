"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useCRM, type CRMData } from "../crm";
import { Dialog, Icon, PageHeader } from "../ui";
import {
  accountOf,
  appendActivity,
  CardHeading,
  Chip,
  ContactSelect,
  dayMs,
  Empty,
  Field,
  Metrics,
  nameOf,
  now,
  numberTime,
  outcomes,
  personOf,
  PersonAvatar,
  relative,
  SearchField,
  Segment,
  today,
  useWorkQuery,
  useCalmMotion,
} from "./common";

function recordCall(d: CRMData, contact: string, outcome: string, secs: number, note: string) {
  const c = personOf(d, contact);
  if (!c) return;
  const t = now();
  const body = note.trim() || (outcome === "missed" ? "No answer." : "Call logged.");
  d.calls.unshift({
    id: "k" + ++d.seq,
    contact,
    t,
    secs: Math.max(0, Math.round(secs)),
    dir: "out",
    outcome,
    note: body,
    who: d.me,
  });
  if (outcome !== "missed") c.seen = t;
  appendActivity(d, "call", `Call with ${nameOf(c)}`, body, c.id);
}
export function CallsPage() {
  const { data, open } = useCRM();
  const recent = data.calls.filter((x) => x.t >= today - 6 * dayMs),
    talked = recent.filter((x) => x.outcome === "connected"),
    seconds = talked.reduce((a, b) => a + b.secs, 0);
  return (
    <div className="page work-page">
      <PageHeader
        title="Calls"
        description="Ring a client, then log what you agreed while it is fresh."
      >
        <button className="btn" onClick={() => open("new-call")}>
          <Icon name="plus" />
          Log a past call
        </button>
      </PageHeader>
      <Metrics
        items={[
          {
            label: "Calls this week",
            icon: "phone",
            value: recent.length,
            foot: `${talked.length} talked · ${recent.length - talked.length} not`,
          },
          {
            label: "Talk time",
            icon: "clock",
            value: seconds / 60,
            format: (n) => Math.round(n) + " min",
            foot: "over the last 7 days",
          },
          {
            label: "Connect rate",
            icon: "check",
            value: recent.length ? (talked.length / recent.length) * 100 : 0,
            format: (n) => Math.round(n) + "%",
            foot: "calls that reached someone",
          },
          {
            label: "Average call",
            icon: "hourglass",
            value: talked.length ? seconds / talked.length : 0,
            format: (n) => numberTime(Math.round(n)),
            foot: "when someone answered",
          },
        ]}
      />
      <div className="wk-calls">
        <Dialer />
        <CallLog />
      </div>
    </div>
  );
}
function Dialer() {
  const { data, update, toast } = useCRM();
  const calm = useCalmMotion();
  const [person, setPerson] = useState(data.focus),
    [phase, setPhase] = useState<"idle" | "ringing" | "live" | "wrap">("idle"),
    [secs, setSecs] = useState(0),
    [muted, mute] = useState(false),
    [hold, setHold] = useState(false),
    [outcome, setOutcome] = useState("connected"),
    [note, setNote] = useState("");
  const c = personOf(data, person);
  useEffect(() => {
    if (phase !== "ringing") return;
    const timer = setTimeout(() => setPhase("live"), calm ? 200 : 1600);
    return () => clearTimeout(timer);
  }, [phase, calm]);
  useEffect(() => {
    if (phase !== "live" || hold) return;
    const timer = setInterval(() => setSecs((x) => x + 1), 1000);
    return () => clearInterval(timer);
  }, [phase, hold]);
  const start = () => {
    setSecs(0);
    mute(false);
    setHold(false);
    setPhase("ringing");
  };
  const stop = () => {
    setOutcome(phase === "ringing" ? "missed" : "connected");
    setPhase("wrap");
  };
  function save(e: FormEvent) {
    e.preventDefault();
    update((d) =>
      recordCall(
        d,
        person,
        outcome,
        outcome === "connected" ? Math.max(1, secs) : outcome === "voicemail" ? 40 : 0,
        note,
      ),
    );
    toast(`Call with ${c?.first} logged${outcome === "connected" ? " · " + numberTime(secs) : ""}`);
    setNote("");
    setPhase("idle");
  }
  return (
    <section className={"card wk-tinted wk-dial phase-" + phase} aria-live="polite">
      <CardHeading
        title={
          phase === "idle"
            ? "Dialer"
            : phase === "ringing"
              ? "Calling…"
              : phase === "live"
                ? "On a call"
                : "How did it go?"
        }
      >
        {phase === "live" && <span className="wk-status is-connected">Live</span>}
      </CardHeading>
      <div className="wk-dial-face">
        <i />
        <PersonAvatar data={data} id={person} size={112} />
      </div>
      <h2>{nameOf(c)}</h2>
      <p>
        {c?.title} · {accountOf(data, c?.account)}
      </p>
      <b className="wk-dial-num">{c?.phone || "No number on file"}</b>
      {phase === "idle" && (
        <>
          <label className="sr-only" htmlFor="clivo-dial-who">
            Who to call
          </label>
          <ContactSelect id="clivo-dial-who" value={person} onChange={setPerson} />
          <div className="wk-quickpeople" aria-label="Starred people">
            {data.contacts
              .filter((c) => c.starred)
              .slice(0, 5)
              .map((c) => (
                <button
                  key={c.id}
                  onClick={() => setPerson(c.id)}
                  title={nameOf(c)}
                  aria-pressed={person === c.id}
                >
                  <PersonAvatar data={data} id={c.id} size={28} />
                  {c.first}
                </button>
              ))}
          </div>
          <button className="btn wk-call-now" disabled={!c?.phone} onClick={start}>
            <Icon name="phone" />
            Call {c?.first}
          </button>
        </>
      )}
      {(phase === "live" || phase === "ringing") && (
        <>
          <output className="wk-dial-clock" aria-label="Call length">
            {phase === "ringing" ? "Ringing" : numberTime(secs) + (hold ? " · on hold" : "")}
          </output>
          <div className="wk-dial-tools">
            <label>
              <button
                className="wk-switch"
                role="switch"
                aria-label="Mute"
                aria-checked={muted}
                onClick={() => mute(!muted)}
              />
              Mute
            </label>
            <label>
              <button
                className="wk-switch"
                role="switch"
                aria-label="Hold"
                disabled={phase !== "live"}
                aria-checked={hold}
                onClick={() => setHold(!hold)}
              />
              Hold
            </label>
          </div>
          <button className="btn wk-end-call" onClick={stop}>
            <Icon name="phoneOff" />
            End call
          </button>
        </>
      )}
      {phase === "wrap" && (
        <form className="wk-form wk-wrap-call" onSubmit={save}>
          <Segment label="Outcome" options={outcomes} value={outcome} onChange={setOutcome} />
          <Field label="What you agreed">
            <textarea
              className="wk-input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                outcome === "connected" ? "Phased option by Friday…" : "Try again tomorrow morning"
              }
            />
          </Field>
          <div className="wk-foot">
            <button
              className="btn btn--ghost"
              type="button"
              onClick={() => {
                setNote("");
                setPhase("idle");
              }}
            >
              Discard
            </button>
            <button type="submit" className="btn btn--primary">
              <Icon name="check" />
              Log call
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
function CallLog() {
  const { data, open } = useCRM();
  const { query, set } = useWorkQuery();
  const search = query.get("q") ?? "",
    dir = query.get("dir") ?? "all",
    outcome = query.get("outcome") ?? "all";
  const records = data.calls
    .filter(
      (r) =>
        (outcome === "all" || outcome === r.outcome) &&
        (dir === "all" || dir === r.dir) &&
        [
          nameOf(personOf(data, r.contact)),
          r.note,
          accountOf(data, personOf(data, r.contact)?.account),
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .toSorted((a, b) => b.t - a.t);
  return (
    <section className="card wk-call-log">
      <CardHeading title="Call log" meta={`${records.length} of ${data.calls.length}`} />
      <div className="wk-toolbar">
        <SearchField
          value={search}
          placeholder="Search people or notes"
          onChange={(q) => set({ q })}
        />
        <Segment
          label="Direction"
          options={{ all: "All", out: "Made", in: "Received" }}
          value={dir}
          onChange={(v) => set({ dir: v === "all" ? undefined : v })}
        />
        <div className="wk-chips">
          {Object.entries({ all: "Any outcome", ...outcomes }).map(([k, v]) => (
            <Chip
              key={k}
              label={v}
              active={outcome === k}
              onClick={() => set({ outcome: k === "all" ? undefined : k })}
            />
          ))}
        </div>
      </div>
      {records.length ? (
        <div className="wk-tablewrap">
          <table className="wk-table">
            <thead>
              <tr>
                {["Who", "Outcome", "Note", "By", "Length", "When"].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map((r) => {
                const c = personOf(data, r.contact);
                return (
                  <tr
                    key={r.id}
                    tabIndex={0}
                    onClick={() => open("contact", r.contact)}
                    onKeyDown={(e) => {
                      if (["Enter", " "].includes(e.key)) {
                        e.preventDefault();
                        open("contact", r.contact);
                      }
                    }}
                  >
                    <td data-label="Who">
                      <div className="wk-call-who">
                        <span className={"wk-direction is-" + r.dir}>
                          <Icon name={r.dir === "in" ? "arrowDown" : "arrowUp"} size={13} />
                        </span>
                        <PersonAvatar data={data} id={r.contact} size={28} />
                        <span className="wk-persontext">
                          <b>{nameOf(c)}</b>
                          <small>{accountOf(data, c?.account)}</small>
                        </span>
                      </div>
                    </td>
                    <td data-label="Outcome">
                      <span className={"wk-status is-" + r.outcome}>{outcomes[r.outcome]}</span>
                    </td>
                    <td data-label="Note" className="wk-call-note">
                      {r.note}
                    </td>
                    <td data-label="By">
                      <span className="wk-inline-person">
                        <PersonAvatar data={data} id={r.who} size={28} />
                        {data.team.find((p) => p.id === r.who)?.name.split(" ")[0]}
                      </span>
                    </td>
                    <td data-label="Length">
                      {r.secs >= 60
                        ? Math.round(r.secs / 60) + " min"
                        : r.secs
                          ? r.secs + "s"
                          : "—"}
                    </td>
                    <td data-label="When">
                      <small>{relative(r.t)}</small>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          icon="phone"
          title="No calls match"
          body="Try another outcome or direction."
          action="Clear filters"
          onClick={() => set({ q: undefined, outcome: undefined, dir: undefined })}
        />
      )}
    </section>
  );
}
export function CallDialog() {
  const { data, dialog, update, close, toast } = useCRM();
  const [who, setWho] = useState(dialog?.params?.contact ?? dialog?.id ?? data.focus),
    [outcome, setOutcome] = useState("connected"),
    [mins, setMins] = useState("12"),
    [note, setNote] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    update((d) =>
      recordCall(
        d,
        who,
        outcome,
        outcome === "connected" ? Math.max(1, Number(mins)) * 60 : outcome === "voicemail" ? 40 : 0,
        note,
      ),
    );
    close();
    toast("Call with " + nameOf(personOf(data, who)) + " logged");
  }
  return (
    <Dialog title="Log a call">
      <form className="wk-form" onSubmit={submit}>
        <Field label="Who">
          <ContactSelect label="Who" value={who} onChange={setWho} />
        </Field>
        <Segment label="Outcome" value={outcome} options={outcomes} onChange={setOutcome} />
        {outcome === "connected" && (
          <Field label="Minutes">
            <input
              className="wk-input"
              inputMode="numeric"
              value={mins}
              onChange={(e) => setMins(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
        )}
        <Field label="Notes">
          <textarea
            className="wk-input"
            placeholder="What did you agree?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <div className="wk-foot">
          <button type="button" className="btn btn--ghost" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            <Icon name="phone" />
            Log call
          </button>
        </div>
      </form>
    </Dialog>
  );
}
