"use client";

import { useState, type ReactNode } from "react";
import { useCRM } from "../crm";
import { Avatar, Dialog, Icon } from "../ui";
import {
  cash,
  changeStage,
  clock,
  companyName,
  fullName,
  health,
  isOpen,
  lastTouch,
  openStates,
  productOf,
  setTaskDone,
  shortDate,
  sources,
  stageOf,
  sum,
  taskKinds,
  weighted,
  type Company,
  type Contact,
  type Deal,
} from "./model";
import {
  Action,
  contactLabel,
  Health,
  MarkStar,
  PersonCell,
  ProductIcon,
  SalesLink,
  Tag,
  TeamFaces,
} from "./parts";

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="s-facts">
      {rows.map(([label, content]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{content}</dd>
        </div>
      ))}
    </dl>
  );
}
export function DealDrawer({ deal }: { deal: Deal }) {
  const { data, open, close, go, update, toast } = useCRM();
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState(deal.note ?? "");
  const stage = stageOf(deal.stage);
  const product = productOf(deal.product);
  const owner = data.team.find((m) => m.id === deal.owner);
  const tasks = data.tasks.filter((t) => t.deal === deal.id).sort((a, b) => a.t - b.t);
  const index = openStates.findIndex((s) => s.id === deal.stage);
  function move(to: string) {
    const previous = deal.stage;
    update((d) => changeStage(d, deal.id, to));
    toast(
      to === "won"
        ? deal.name + " won — " + cash(deal.value)
        : to === "lost"
          ? deal.name + " marked lost"
          : deal.name + " → " + stageOf(to).name,
      () => update((d) => changeStage(d, deal.id, previous)),
    );
  }
  function remove() {
    const index = data.deals.findIndex((d) => d.id === deal.id);
    update((d) => {
      d.deals.splice(index, 1);
    });
    close();
    toast(deal.name + " deleted", () =>
      update((d) => {
        if (!d.deals.some((x) => x.id === deal.id)) d.deals.splice(index, 0, deal);
      }),
    );
  }
  function saveNote() {
    if (note === (deal.note ?? "")) return;
    update((s) => {
      const found = s.deals.find((d) => d.id === deal.id);
      if (found) found.note = note.trim();
    });
    toast("Note saved");
  }
  if (confirm)
    return (
      <Dialog title={"Delete " + deal.name + "?"} onClose={() => setConfirm(false)}>
        <p>It leaves the pipeline, the company and every report.</p>
        <div className="s-form-actions">
          <Action onClick={() => setConfirm(false)}>Cancel</Action>
          <Action primary onClick={remove}>
            Delete
          </Action>
        </div>
      </Dialog>
    );
  return (
    <Dialog
      drawer
      title={deal.name}
      description={companyName(data, deal.account) + " · opened " + shortDate(deal.created)}
      footer={
        <div className="s-drawer-actions">
          <MarkStar kind="deals" id={deal.id} name={deal.name} />
          <Action className="s-quiet s-danger" icon="trash" onClick={() => setConfirm(true)}>
            Delete
          </Action>
          <i className="s-flex-spacer" />
          <Action
            primary
            onClick={() => {
              close();
              go("contacts/profile/" + deal.contact);
            }}
          >
            Open contact
          </Action>
        </div>
      }
    >
      <div className="s-deal-drawer">
        <div className="s-draw-hero">
          <ProductIcon id={deal.product} size={40} />
          <span>
            <b>{cash(deal.value)}</b>
            <small>
              {product.name}
              {deal.kw > 0 ? " · " + deal.kw + " kW" : ""}
            </small>
          </span>
          <Tag>{stage.name}</Tag>
        </div>
        {isOpen(deal) ? (
          <>
            <h3>Stage</h3>
            <div className="s-stage-track">
              {openStates.map((s, i) => (
                <div key={s.id} data-complete={i <= index}>
                  <i />
                  <small>{s.name}</small>
                </div>
              ))}
            </div>
            <div className="s-stage-actions">
              {index < 4 && (
                <Action primary onClick={() => move(openStates[index + 1].id)}>
                  Next stage <Icon name="chevR" size={14} />
                </Action>
              )}
              <Action icon="check" className="s-accent" onClick={() => move("won")}>
                Mark won
              </Action>
              <Action className="s-quiet s-danger" onClick={() => move("lost")}>
                Lost
              </Action>
            </div>
          </>
        ) : (
          <div className="s-closed">
            <Icon name={deal.stage === "won" ? "award" : "x"} size={18} />
            <span>
              {stage.name} on {shortDate(deal.close, true)}
            </span>
            <button type="button" onClick={() => move("negotiation")}>
              Reopen
            </button>
          </div>
        )}
        <Facts
          rows={[
            [
              "Company",
              <SalesLink key="a" href={"accounts/" + deal.account}>
                {companyName(data, deal.account)}
              </SalesLink>,
            ],
            [
              "Contact",
              <SalesLink key="c" href={"contacts/profile/" + deal.contact}>
                {contactLabel(data, deal.contact)}
              </SalesLink>,
            ],
            ["Owner", owner?.name ?? "—"],
            [
              "Weighted",
              <span key="v">
                {cash(weighted(deal))} <small>· {Math.round(stage.odds * 100)}% odds</small>
              </span>,
            ],
            ["Opened", shortDate(deal.created, true)],
            ["Expected close", shortDate(deal.close, true)],
          ]}
        />
        <h3>Team</h3>
        <div className="s-team-list">
          {deal.team.map((id) => {
            const m = data.team.find((t) => t.id === id);
            return (
              m && (
                <div key={m.id} className="s-cell">
                  <Avatar src={m.photo} name={m.name} size={28} />
                  <span className="s-cell-text">
                    <b>{m.name}</b>
                    <small>{m.role}</small>
                  </span>
                </div>
              )
            );
          })}
        </div>
        <h3>Scheduled</h3>
        {tasks.length ? (
          <ul className="s-list">
            {tasks.map((t) => (
              <li key={t.id}>
                <span className={"s-kind tone-" + (taskKinds[t.kind]?.color ?? "plain")}>
                  <Icon name={taskKinds[t.kind]?.icon ?? "calendar"} size={15} />
                </span>
                <span className="s-cell-text">
                  <b>{t.title}</b>
                  <small>
                    {shortDate(t.t, true)}, {clock(t.t)}
                  </small>
                </span>
                <button
                  type="button"
                  className={"s-tick" + (t.done ? " on" : "")}
                  aria-label={"Done: " + t.title}
                  onClick={() => update((s) => setTaskDone(s, t.id))}
                >
                  {t.done && <Icon name="check" size={14} />}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <small>Nothing scheduled.</small>
        )}
        <Action
          icon="plus"
          className="s-small-btn"
          onClick={() => open("new-task", undefined, { deal: deal.id, contact: deal.contact })}
        >
          Schedule something
        </Action>
        <h3>Note</h3>
        <textarea
          aria-label="Deal note"
          className="s-textarea"
          value={note}
          placeholder="Anything the team should know"
          onChange={(e) => setNote(e.target.value)}
          onBlur={saveNote}
        />
      </div>
    </Dialog>
  );
}

export function ContactDrawer({ person }: { person: Contact }) {
  const { data, open, close, go } = useCRM();
  const deals = data.deals.filter((d) => d.contact === person.id);
  const team = [...new Set(deals.flatMap((d) => d.team))];
  return (
    <Dialog
      drawer
      title={fullName(person)}
      description={person.title + " · " + companyName(data, person.account)}
      footer={
        <div className="s-drawer-actions">
          <MarkStar kind="contacts" name={fullName(person)} id={person.id} />
          <i className="s-flex-spacer" />
          <Action icon="phone" onClick={() => open("new-call", undefined, { contact: person.id })}>
            Log call
          </Action>
          <Action
            primary
            onClick={() => {
              close();
              go("contacts/profile/" + person.id);
            }}
          >
            Open profile
          </Action>
        </div>
      }
    >
      <div className="s-preview-person">
        <Avatar src={person.photo} name={fullName(person)} size={72} />
        <div>
          <TeamFaces ids={team} size={30} limit={5} />
          <small>
            {deals.length} deals · last contacted {lastTouch(person.seen)}
          </small>
        </div>
      </div>
      <Facts
        rows={[
          ["Email", person.email],
          ["Phone", person.phone],
          ["Owner", data.team.find((m) => m.id === person.owner)?.name ?? "—"],
          ["Came from", person.sources.map((s) => sources[s]?.name ?? s).join(", ")],
        ]}
      />
    </Dialog>
  );
}
export function CompanyDrawer({ company }: { company: Company }) {
  const { data, go, open, close } = useCRM();
  const deals = data.deals
    .filter((d) => d.account === company.id)
    .sort((a, b) => b.created - a.created);
  const contacts = data.contacts.filter((c) => c.account === company.id);
  return (
    <Dialog
      drawer
      title={company.name}
      description={
        company.industry +
        " · " +
        company.city +
        " · " +
        company.sites +
        (company.sites === 1 ? " site" : " sites")
      }
      footer={
        <div className="s-drawer-actions">
          <MarkStar kind="accounts" id={company.id} name={company.name} />
          <i className="s-flex-spacer" />
          <Action
            primary
            icon="plus"
            onClick={() => open("new-deal", undefined, { account: company.id })}
          >
            New deal
          </Action>
        </div>
      }
    >
      <div className="s-deal-drawer">
        <div className="s-company-preview-kpis">
          <div>
            <small>Won to date</small>
            <b>{cash(sum(deals.filter((d) => d.stage === "won")))}</b>
          </div>
          <div>
            <small>Open pipeline</small>
            <b>{cash(sum(deals.filter(isOpen)))}</b>
          </div>
          <div>
            <small>Health</small>
            <Health value={health(data, company.id)} />
          </div>
        </div>
        <h3>People</h3>
        <ul className="s-list">
          {contacts.map((p) => (
            <li key={p.id}>
              <PersonCell src={p.photo} name={fullName(p)} caption={p.title} />
              <button
                type="button"
                className="s-link-text"
                onClick={() => {
                  close();
                  go("contacts/profile/" + p.id);
                }}
              >
                Profile
              </button>
            </li>
          ))}
        </ul>
        <h3>Deals</h3>
        <ul className="s-list">
          {deals.slice(0, 8).map((d) => (
            <li key={d.id}>
              <button type="button" className="s-row-link" onClick={() => open("deal", d.id)}>
                <span className="s-cell-text">
                  <b>{d.name}</b>
                  <small>
                    {cash(d.value)} · {shortDate(d.close, true)}
                  </small>
                </span>
                <Tag>{stageOf(d.stage).name}</Tag>
              </button>
            </li>
          ))}
        </ul>
        <Facts
          rows={[
            ["Owner", data.team.find((m) => m.id === company.owner)?.name ?? "—"],
            ["Website", company.site],
            ["Customer since", shortDate(company.since, true)],
            ["Employees", company.employees.toLocaleString("en-US")],
          ]}
        />
      </div>
    </Dialog>
  );
}
