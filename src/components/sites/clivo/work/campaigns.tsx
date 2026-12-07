"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useCRM } from "../crm";
import { Dialog, Icon, PageHeader } from "../ui";
import {
  appendActivity,
  audiences,
  type Campaign,
  Chip,
  dayMs,
  Empty,
  Field,
  Metrics,
  now,
  qty,
  Segment,
  stamp,
  useWorkQuery,
  useCalmMotion,
} from "./common";

const statuses: Record<string, string> = {
  sending: "Sending",
  scheduled: "Scheduled",
  draft: "Draft",
  sent: "Sent",
};
const rate = (n: number, total: number) => (total ? (n / total) * 100 : 0);
const percentage = (v: number) => v.toFixed(1) + "%";
const audienceSize = (c: Campaign) => audiences[c.segment] ?? 300;

export function CampaignDelivery() {
  const { data, update, toast } = useCRM();
  const calm = useCalmMotion();
  const outstanding = data.campaigns
    .filter((c) => c.status === "sending")
    .map((c) => c.id)
    .join(",");
  useEffect(() => {
    if (!outstanding) return;
    const started = performance.now(),
      duration = calm ? 0 : 4000;
    const ids = new Set(outstanding.split(","));
    function deliver() {
      const t = duration ? Math.min(1, (performance.now() - started) / duration) : 1;
      const p = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
      update((d) => {
        for (const c of d.campaigns) {
          if (!ids.has(c.id) || c.status !== "sending") continue;
          c.sent = Math.max(c.sent, Math.round(audienceSize(c) * p));
          c.opens = Math.round(c.sent * 0.41);
          c.clicks = Math.round(c.sent * 0.11);
          c.replies = Math.round(c.sent * 0.018);
          if (t === 1) c.status = "sent";
        }
      });
      if (t === 1) {
        clearInterval(timer);
        toast("Campaign sent");
      }
    }
    const timer = setInterval(deliver, 100);
    if (calm) deliver();
    return () => clearInterval(timer);
  }, [outstanding, update, toast, calm]);
  return null;
}

function CampaignCard({ c }: { c: Campaign }) {
  const { open, update } = useCRM();
  function send() {
    update((d) => {
      const x = d.campaigns.find((p) => p.id === c.id);
      if (!x || !["scheduled", "draft"].includes(x.status)) return;
      x.status = "sending";
      x.t = now();
    });
  }
  return (
    <article className="card wk-campaign">
      <button
        className="wk-cover-btn"
        aria-label={"Open " + c.name}
        onClick={() => open("campaign", c.id)}
      />
      <div className="wk-camptop">
        <span className={"wk-status is-" + c.status}>{statuses[c.status]}</span>
        <small>
          {c.status === "scheduled" ? "Goes out " : c.status === "draft" ? "Edited " : ""}
          {stamp(c.t)}
        </small>
      </div>
      <b className="wk-camp-name">{c.name}</b>
      <p>“{c.subject}”</p>
      <small className="wk-audience">
        <Icon name="users" size={14} />
        {c.segment} · {qty(audienceSize(c))} people
      </small>
      {c.status === "sending" && (
        <div className="wk-sending">
          <small>
            {qty(c.sent)} of {qty(audienceSize(c))}
          </small>
          <span className="wk-meter">
            <i style={{ width: rate(c.sent, audienceSize(c)) + "%" }} />
          </span>
        </div>
      )}
      {c.status === "sending" || c.status === "sent" ? (
        <div className="wk-rates">
          {[
            ["Opened", c.opens],
            ["Clicked", c.clicks],
            ["Replied", c.replies],
          ].map(([label, val]) => (
            <div key={label}>
              <small>{label}</small>
              <b>{percentage(rate(Number(val), c.sent))}</b>
              <span className="wk-meter">
                <i style={{ width: rate(Number(val), c.sent) + "%" }} />
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="wk-camp-actions">
          <button className="btn btn--sm btn--primary" onClick={send}>
            <Icon name="send" />
            Send now
          </button>
          {c.status === "draft" && (
            <button
              className="btn btn--sm btn--ghost wk-danger"
              onClick={() => open("delete-campaign", c.id)}
            >
              <Icon name="trash" />
              Delete
            </button>
          )}
        </div>
      )}
    </article>
  );
}
export function CampaignsPage() {
  const { data, open } = useCRM();
  const { query, set } = useWorkQuery();
  const status = query.get("status") ?? "all";
  const sent = data.campaigns.filter((c) => c.sent > 0),
    quarter = sent.filter((c) => c.t >= new Date(2026, 9, 1).getTime());
  const sum = (items: Campaign[], key: "sent" | "opens" | "clicks" | "replies") =>
    items.reduce((s, c) => s + c[key], 0);
  const filtered = data.campaigns.filter((c) => status === "all" || status === c.status);
  return (
    <div className="page work-page">
      <PageHeader
        title="Campaigns"
        description="Emails to a whole segment at once, and how each one landed."
      >
        <button className="btn btn--primary" onClick={() => open("new-campaign")}>
          <Icon name="plus" />
          New campaign
        </button>
      </PageHeader>
      <Metrics
        items={[
          {
            label: "Sent this quarter",
            icon: "send",
            value: sum(quarter, "sent"),
            foot: `${quarter.length} campaign${quarter.length === 1 ? "" : "s"}`,
          },
          {
            label: "Average open rate",
            icon: "mail",
            value: rate(sum(sent, "opens"), sum(sent, "sent")),
            format: percentage,
            foot: "Industry average 21%",
          },
          {
            label: "Average click rate",
            icon: "arrowUR",
            value: rate(sum(sent, "clicks"), sum(sent, "sent")),
            format: percentage,
            foot: "Of everyone sent",
          },
          {
            label: "Replies this quarter",
            icon: "chat",
            value: sum(quarter, "replies"),
            foot: "Answered by the team",
          },
        ]}
      />
      <div className="wk-chips wk-status-filter" role="group" aria-label="Status">
        {Object.entries({ all: "All", ...statuses }).map(([k, v]) => (
          <Chip
            key={k}
            label={v}
            active={status === k}
            count={
              k === "all"
                ? data.campaigns.length
                : data.campaigns.filter((c) => c.status === k).length
            }
            onClick={() => set({ status: k === "all" ? undefined : k })}
          />
        ))}
      </div>
      {filtered.length ? (
        <div className="wk-campaigns" key={status}>
          {filtered.map((c) => (
            <CampaignCard key={c.id} c={c} />
          ))}
        </div>
      ) : (
        <section className="card">
          <Empty
            icon="send"
            title="No campaigns yet"
            body="Write one to a segment and watch it land."
            action={status === "all" ? "New campaign" : "Show all"}
            onClick={() => (status === "all" ? open("new-campaign") : set({ status: undefined }))}
          />
        </section>
      )}
    </div>
  );
}
export function CampaignDialog() {
  const { data, dialog, close, update, toast } = useCRM();
  const c = data.campaigns.find((c) => c.id === dialog?.id);
  if (!c) return null;
  if (dialog?.kind === "delete-campaign")
    return (
      <Dialog title={`Delete “${c.name}”?`}>
        <p>The draft and its subject line are removed.</p>
        <div className="wk-foot">
          <button className="btn" onClick={close}>
            Cancel
          </button>
          <button
            className="btn btn--primary"
            onClick={() => {
              const at = data.campaigns.findIndex((x) => x.id === c.id);
              update((d) => {
                d.campaigns = d.campaigns.filter((x) => x.id !== c.id);
              });
              close();
              toast("Campaign deleted", () =>
                update((d) => {
                  d.campaigns.splice(at, 0, c);
                }),
              );
            }}
          >
            Delete
          </button>
        </div>
      </Dialog>
    );
  const values = [audienceSize(c), c.sent, c.opens, c.clicks, c.replies];
  return (
    <Dialog drawer title={c.name} description={`${statuses[c.status]} · ${c.segment}`}>
      <div className="wk-funnel">
        <p>“{c.subject}”</p>
        {["Audience", "Sent", "Opened", "Clicked", "Replied"].map((label, i) => (
          <div key={label} className="wk-funnel-row">
            <span className="wk-persontext">
              <b>{label}</b>
              <small>
                {i
                  ? `${Math.round(rate(values[i], values[i - 1]))}% of the step before`
                  : c.segment}
              </small>
            </span>
            <span className="wk-meter">
              <i style={{ width: rate(values[i], values[0]) + "%" }} />
            </span>
            <b>{qty(values[i])}</b>
          </div>
        ))}
        {!c.sent && <small>Nothing sent yet — figures fill in as it goes out.</small>}
      </div>
    </Dialog>
  );
}
export function NewCampaignDialog() {
  const { close, update, go, toast } = useCRM();
  const [name, setName] = useState(""),
    [subject, setSubject] = useState(""),
    [segment, setSegment] = useState("Customers · all"),
    [when, setWhen] = useState("now"),
    [error, setError] = useState<Record<string, string>>({});
  function save(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 3) {
      setError({ name: "Name the campaign (3 letters or more)." });
      return;
    }
    if (subject.trim().length < 6) {
      setError({ subject: "A subject line of at least 6 characters." });
      return;
    }
    const t = now() + (when === "now" ? 0 : 2 * dayMs);
    update((d) => {
      d.campaigns.unshift({
        id: `p${++d.seq}`,
        name: name.trim(),
        subject: subject.trim(),
        segment,
        status: when === "now" ? "sending" : "scheduled",
        t,
        sent: 0,
        opens: 0,
        clicks: 0,
        replies: 0,
      });
      appendActivity(
        d,
        "campaign",
        `${when === "now" ? "Sending" : "Scheduled"}: ${name.trim()}`,
        segment,
      );
    });
    close();
    go("/clivo/campaigns");
    if (when !== "now") toast(`${name} scheduled for ${stamp(t)}`);
  }
  return (
    <Dialog title="New campaign">
      <form className="wk-form" onSubmit={save}>
        <Field label="Campaign name" error={error.name}>
          <input
            className="wk-input"
            autoFocus
            placeholder="Spring battery offer"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Subject line" error={error.subject}>
          <input
            className="wk-input"
            placeholder="Store your sun for the evening peak"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </Field>
        <Field label="Audience">
          <select className="wk-input" value={segment} onChange={(e) => setSegment(e.target.value)}>
            {Object.keys(audiences).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <small>{qty(audiences[segment])} people</small>
        </Field>
        <Segment
          label="When"
          icons={{ now: "send", later: "calendar" }}
          options={{ now: "Send now", later: "In two days" }}
          value={when}
          onChange={setWhen}
        />
        <div className="wk-foot">
          <button className="btn btn--ghost" type="button" onClick={close}>
            Cancel
          </button>
          <button className="btn btn--primary" type="submit">
            {when === "now" ? "Send campaign" : "Schedule"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
