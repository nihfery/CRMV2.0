"use client";
import { useState, type FormEvent } from "react";
import { useCRM, demoNow } from "../crm";
import { CardHeading, Icon, RouteLink } from "../ui";
import faqs from "../data/guides.json";

const topics = [
  ["Pipeline", "Stages, odds, won deals", "funnel"],
  ["Contacts", "Profiles, merges, imports", "users"],
  ["Calendar", "Visits, meetings, sync", "calendar"],
  ["Account", "Look, sign-in, data", "gear"],
];
function Guides() {
  const { query, replaceQuery } = useCRM();
  const search = query.get("q") ?? "";
  const term = search.trim().toLowerCase();
  const [expanded, setExpanded] = useState(faqs[0].question);
  const entries = faqs.filter((f) =>
    [f.topic, f.question, f.answer].join(" ").toLowerCase().includes(term),
  );
  return (
    <>
      <div className="help-topics">
        {topics.map(([title, detail, icon]) => (
          <button
            className="card help-topic"
            key={title}
            aria-pressed={term === title.toLowerCase()}
            onClick={() => {
              replaceQuery({ q: term === title.toLowerCase() ? "" : title });
              setExpanded("");
            }}
          >
            <i>
              <Icon name={icon} />
            </i>
            <span>
              <b>{title}</b>
              <small>{detail}</small>
            </span>
            <em>{faqs.filter((f) => f.topic === title).length}</em>
          </button>
        ))}
      </div>
      <label className="inwrap admin-search">
        <Icon name="search" size={16} />
        <input
          type="search"
          className="input"
          placeholder="Search the answers"
          aria-label="Search help"
          value={search}
          onChange={(e) => replaceQuery({ q: e.target.value })}
        />
      </label>
      <div className="card faq-list">
        {entries.length ? (
          entries.map((f) => (
            <article key={f.question}>
              <button
                aria-expanded={expanded === f.question}
                onClick={() => setExpanded(expanded === f.question ? "" : f.question)}
              >
                  <small className="pill pill--plain">{f.topic}</small>
                <b>{f.question}</b>
                <Icon name="chevD" className="faq-chevron" />
              </button>
              <div className="faq-answer" data-open={expanded === f.question}>
                <div>
                  <p>{f.answer}</p>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="empty">
            <span className="empty__icon">
              <Icon name="help" />
            </span>
            <b>No answers for “{search}”</b>
            <p>Ask us instead — we reply within the hour on weekdays.</p>
          </div>
        )}
      </div>
      <section className="help-cta">
        <i>
          <Icon name="chat" />
        </i>
        <span>
          <b>Still stuck?</b>
          <small>Write to a real person. On weekdays we reply within the hour.</small>
        </span>
        <RouteLink className="btn btn--primary" href="/clivo/help/contact">
          <Icon name="send" size={15} />
          Write to us
        </RouteLink>
      </section>
    </>
  );
}
function Support() {
  const { data, update, toast, appearance } = useCRM();
  const [errors, setErrors] = useState({ subject: "", description: "" });
  const [sending, setSending] = useState(false);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const subject = String(values.get("subject") ?? "").trim(),
      description = String(values.get("description") ?? "").trim();
    const invalid = {
      subject: subject.length < 4 ? "Give it a short subject." : "",
      description: description.length < 15 ? "Tell us a little more (15 characters or so)." : "",
    };
    setErrors(invalid);
    if (invalid.subject || invalid.description) {
      form
        .querySelector<HTMLElement>(invalid.subject ? '[name="subject"]' : '[name="description"]')
        ?.focus();
      return;
    }
    setSending(true);
    if (appearance.motion !== "calm" && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      await new Promise((resolve) => setTimeout(resolve, 600));
    let id = "";
    update((d) => {
      id = "CL-" + (2208 + d.tickets.length);
      d.tickets.unshift({
        id,
        t: demoNow(),
        topic: String(values.get("topic")),
        subject,
        status: "open",
      });
    });
    for (const field of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input,textarea",
    ))
      field.value = "";
    setSending(false);
    toast("Ticket " + id + " sent — we reply within the hour");
  }
  return (
    <div className="admin-two">
      <section className="card">
        <CardHeading title="Write to us" />
        <form className="formstack" noValidate onSubmit={send}>
          <label className="field">
            <span>Topic</span>
            <select name="topic">
              {["Pipeline", "Contacts", "Calendar", "Inbox", "Something else"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Subject</span>
            <input
              name="subject"
              aria-invalid={!!errors.subject}
              aria-describedby={errors.subject ? "ticket-subject-error" : undefined}
            />
            {errors.subject && (
              <small id="ticket-subject-error" className="bad" role="alert">
                {errors.subject}
              </small>
            )}
          </label>
          <label className="field">
            <span>What happened</span>
            <textarea
              name="description"
              rows={4}
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? "ticket-description-error" : undefined}
            />
            {errors.description && (
              <small id="ticket-description-error" className="bad" role="alert">
                {errors.description}
              </small>
            )}
          </label>
          <button type="submit" className="btn btn--primary" disabled={sending} aria-busy={sending}>
            <Icon name={sending ? "refresh" : "send"} size={15} />
            {sending ? "Sending…" : "Send"}
          </button>
        </form>
      </section>
      <section className="card">
        <CardHeading title="Your tickets" note={data.tickets.length} />
        {data.tickets.map((t) => (
          <div className="admin-row" key={t.id}>
            <span className="admin-row-text">
              <b>{t.subject}</b>
              <small>
                {t.id} · {t.topic} ·{" "}
                {new Date(t.t).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </small>
            </span>
            <span className={"pill " + (t.status === "answered" ? "pill--good" : "pill--info")}>
              {t.status.charAt(0).toUpperCase() + t.status.slice(1)}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
export function Help({ section }: { section: string }) {
  return section === "contact" ? <Support /> : <Guides />;
}
