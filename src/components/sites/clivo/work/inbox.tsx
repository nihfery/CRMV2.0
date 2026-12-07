"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCRM } from "../crm";
import { Dialog, Icon, PageHeader, RouteLink } from "../ui";
import {
  accountOf,
  appendActivity,
  Chip,
  clock,
  ContactSelect,
  Empty,
  Field,
  nameOf,
  now,
  personOf,
  PersonAvatar,
  relative,
  SearchField,
  stamp,
  type Thread,
  TinyButton,
  useMedia,
  useWorkQuery,
  useCalmMotion,
} from "./common";

const folders = {
  inbox: "Inbox",
  sent: "Sent",
  archive: "Archive",
  starred: "Starred",
};
const folderIcons = {
  inbox: "inbox",
  sent: "send",
  archive: "archive",
  starred: "star",
};
const labels = {
  all: "All",
  deal: "Deals",
  support: "Support",
  billing: "Billing",
};
const inside = (t: Thread, folder: string) =>
  folder === "starred" ? t.starred : t.folder === folder;
const lastMessage = (t: Thread) => t.msgs[t.msgs.length - 1];

export function InboxPage() {
  const { data, open, update } = useCRM();
  const { query, set } = useWorkQuery();
  const desktop = useMedia("(min-width: 1000px)", true);
  const folder = query.get("folder") ?? "inbox",
    label = query.get("label") ?? "all",
    search = query.get("q") ?? "",
    selected = query.get("t");
  const term = search.trim().toLowerCase();
  const threads = data.threads
    .filter((t) => {
      const person = personOf(data, t.contact);
      return (
        inside(t, folder) &&
        (label === "all" || t.label === label) &&
        [
          t.subject,
          nameOf(person),
          accountOf(data, person?.account),
          ...t.msgs.map((m) => m.body),
        ].some((s) => s.toLowerCase().includes(term))
      );
    })
    .toSorted((a, b) => lastMessage(b).t - lastMessage(a).t);
  const thread =
    data.threads.find((t) => t.id === selected) ?? (desktop && !selected ? threads[0] : undefined);
  const unread = thread?.unread;
  useEffect(() => {
    if (selected && unread)
      update((d) => {
        const record = d.threads.find((t) => t.id === selected);
        if (record) record.unread = false;
      });
  }, [selected, unread, update]);
  return (
    <div className="page work-page">
      <PageHeader
        title="Inbox"
        description="Every email with a client, next to the deal it is about."
      >
        <button className="btn btn--primary" onClick={() => open("compose")}>
          <Icon name="edit" />
          New email
        </button>
      </PageHeader>
      <div
        className={"wk-mail" + (thread ? " wk-has-thread" : "")}
        data-auto-preview={(thread && !selected) || undefined}
      >
        <section className="card wk-mail-list" aria-label="Threads">
          <div className="wk-chips" role="group" aria-label="Folders">
            {(Object.keys(folders) as (keyof typeof folders)[]).map((k) => {
              const count = data.threads.filter(
                (t) => inside(t, k) && (k !== "inbox" || t.unread),
              ).length;
              return (
                <Chip
                  key={k}
                  icon={folderIcons[k]}
                  label={folders[k]}
                  active={folder === k}
                  count={count || undefined}
                  onClick={() => set({ folder: k === "inbox" ? undefined : k })}
                />
              );
            })}
          </div>
          <SearchField value={search} onChange={(q) => set({ q })} placeholder="Search mail" />
          <div className="wk-labels" role="group" aria-label="Labels">
            {Object.entries(labels).map(([k, v]) => (
              <button
                key={k}
                aria-pressed={k === label}
                data-label={k}
                onClick={() => set({ label: k === "all" ? undefined : k })}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="wk-threads" key={folder + label}>
            {threads.map((t) => {
              const last = lastMessage(t),
                c = personOf(data, t.contact);
              return (
                <button
                  key={t.id}
                  className={"wk-thread" + (t.unread ? " unread" : "")}
                  aria-current={t.id === thread?.id || undefined}
                  onClick={() => set({ t: t.id })}
                >
                  <PersonAvatar data={data} id={t.contact} />
                  <span className="wk-thread-text">
                    <span>
                      <b>{nameOf(c)}</b>
                      <small>{relative(last.t)}</small>
                    </span>
                    <strong>
                      {t.starred && <Icon name="star" size={13} />} {t.subject}
                    </strong>
                    <em>
                      {last.from === "me" ? "You: " : ""}
                      {last.body}
                    </em>
                  </span>
                </button>
              );
            })}
            {!threads.length && (
              <Empty
                icon="inbox"
                title="Nothing matches"
                body={
                  term || label !== "all" ? "Try another word or label." : "New mail lands here."
                }
                action="Clear filters"
                onClick={() =>
                  set({
                    q: undefined,
                    label: undefined,
                    folder: undefined,
                    t: undefined,
                  })
                }
              />
            )}
          </div>
        </section>
        <section className="card wk-conversation" aria-label="Conversation">
          {thread ? (
            <Conversation key={thread.id} thread={thread} onBack={() => set({ t: undefined })} />
          ) : (
            <Empty
              icon="mail"
              title="Pick a conversation"
              body="Choose a thread on the left to read and reply."
            />
          )}
        </section>
      </div>
    </div>
  );
}

function Conversation({ thread, onBack }: { thread: Thread; onBack: () => void }) {
  const { data, open, update, toast } = useCRM();
  const [body, setBody] = useState(""),
    [error, setError] = useState("");
  const messages = useRef<HTMLDivElement>(null);
  const c = personOf(data, thread.contact);
  useEffect(() => {
    const pane = messages.current;
    if (pane) pane.scrollTop = pane.scrollHeight;
  }, [thread.msgs.length]);
  function reply(e: FormEvent) {
    e.preventDefault();
    if (body.trim().length < 2) {
      setError("Write a reply first.");
      return;
    }
    update((d) => {
      const m = d.threads.find((t) => t.id === thread.id);
      if (!m) return;
      m.msgs.push({ from: "me", t: now(), body: body.trim() });
      m.unread = false;
      const p = personOf(d, m.contact);
      if (p) p.seen = now();
      appendActivity(d, "email", `Replied to ${nameOf(p)}`, m.subject, m.contact);
    });
    setBody("");
    setError("");
    toast(`Sent to ${c?.first ?? "them"}`);
  }
  function archive() {
    const destination = thread.folder === "archive" ? "inbox" : "archive",
      old = thread.folder;
    update((d) => {
      const m = d.threads.find((t) => t.id === thread.id);
      if (m) m.folder = destination;
    });
    if (destination === "archive") onBack();
    toast(destination === "archive" ? "Archived" : "Moved to inbox", () =>
      update((d) => {
        const m = d.threads.find((t) => t.id === thread.id);
        if (m) m.folder = old;
      }),
    );
  }
  return (
    <>
      <header className="wk-conversation-head">
        <span className="wk-thread-back">
          <TinyButton label="Back to threads" icon="back" onClick={onBack} />
        </span>
        <PersonAvatar data={data} id={thread.contact} size={48} />
        <div className="wk-persontext">
          <b>{nameOf(c)}</b>
          <small>
            {c?.title} · {accountOf(data, c?.account)}
          </small>
        </div>
        <RouteLink
          className="wk-focus-link"
          href={"/clivo/contacts/profile/" + thread.contact}
          onClick={() =>
            update((d) => {
              d.focus = thread.contact;
            })
          }
        >
          Open profile <Icon name="arrowUR" size={14} />
        </RouteLink>
      </header>
      <div className="wk-subject">
        <h2>{thread.subject}</h2>
        <div className="wk-tools">
          <TinyButton
            icon="star"
            label={thread.starred ? "Unstar" : "Star"}
            active={thread.starred}
            onClick={() =>
              update((d) => {
                const m = d.threads.find((t) => t.id === thread.id);
                if (m) m.starred = !m.starred;
              })
            }
          />
          <TinyButton
            icon="archive"
            label={thread.folder === "archive" ? "Move to inbox" : "Archive"}
            onClick={archive}
          />
          <TinyButton
            icon="phone"
            label="Log a call"
            onClick={() => open("new-call", thread.contact)}
          />
          <TinyButton
            icon="calendar"
            label="Schedule"
            onClick={() => open("new-task", thread.contact)}
          />
        </div>
      </div>
      <div className="wk-messages" ref={messages}>
        {thread.msgs.map((m, i) => (
          <div key={i} className={"wk-bubble" + (m.from === "me" ? " outgoing" : "")}>
            {m.from !== "me" && <PersonAvatar data={data} id={thread.contact} size={28} />}
            <div>
              <p>{m.body}</p>
              <small>
                {m.from === "me" ? "You" : c?.first} ·{" "}
                {stamp(m.t, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
                , {clock(m.t)}
              </small>
            </div>
          </div>
        ))}
      </div>
      <form className="wk-reply" onSubmit={reply}>
        <label className="sr-only" htmlFor="clivo-thread-reply">
          Reply to {nameOf(c)}
        </label>
        <textarea
          className="wk-input"
          id="clivo-thread-reply"
          aria-invalid={!!error}
          placeholder={`Reply to ${c?.first}…`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        {error && (
          <small role="alert" className="wk-error">
            {error}
          </small>
        )}
        <div>
          <small>⌘ Enter to send</small>
          <button className="btn btn--primary" type="submit">
            <Icon name="send" />
            Send
          </button>
        </div>
      </form>
    </>
  );
}

export function ComposeDialog() {
  const { data, dialog, update, close, toast } = useCRM();
  const calm = useCalmMotion();
  const [to, setTo] = useState(dialog?.params?.contact ?? dialog?.id ?? data.focus);
  const [subject, setSubject] = useState(""),
    [body, setBody] = useState(""),
    [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function send(e: FormEvent) {
    e.preventDefault();
    if (subject.trim().length < 2) {
      setErrors({ subject: "Add a subject." });
      return;
    }
    if (body.trim().length < 2) {
      setErrors({ body: "Write the message." });
      return;
    }
    setBusy(true);
    setErrors({});
    update((d) => {
      d.threads.unshift({
        id: `m${++d.seq}`,
        contact: to,
        subject: subject.trim(),
        folder: "sent",
        unread: false,
        starred: false,
        msgs: [{ from: "me", t: now(), body: body.trim() }],
      });
      const p = personOf(d, to);
      if (p) p.seen = now();
      appendActivity(d, "email", `Emailed ${nameOf(p)}`, subject.trim(), to);
    });
    timer.current = setTimeout(
      () => {
        close();
        toast("Sent to " + nameOf(personOf(data, to)));
      },
      calm ? 0 : 450,
    );
  }
  return (
    <Dialog title="New email" wide>
      <form className="wk-form" onSubmit={send}>
        <Field label="To">
          <ContactSelect label="To" email value={to} onChange={setTo} />
        </Field>
        <Field label="Subject" error={errors.subject}>
          <input
            autoFocus
            className="wk-input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-invalid={!!errors.subject}
          />
        </Field>
        <Field label="Message" error={errors.body}>
          <textarea
            className="wk-input"
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-invalid={!!errors.body}
          />
        </Field>
        <div className="wk-foot">
          <button type="button" className="btn btn--ghost" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            <Icon name="send" />
            {busy ? "Sending…" : "Send"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
