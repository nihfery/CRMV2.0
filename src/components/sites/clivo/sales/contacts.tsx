"use client";

import { useEffect } from "react";
import { demoNow, useCRM } from "../crm";
import { PageHeader, Tabs } from "../ui";
import {
  cash,
  compact,
  companyName,
  dayMs,
  downloadRows,
  fullName,
  isOpen,
  lastTouch,
  sum,
  titleCase,
  today,
} from "./model";
import {
  Action,
  Chip,
  Column,
  Empty,
  MarkStar,
  Metric,
  NumberReveal,
  Owner,
  PersonCell,
  Search,
  Tag,
} from "./parts";
import { ContactProfile } from "./profile";

export function Contacts() {
  const { data, sub, update } = useCRM();
  const directory = sub === "directory";
  const directId = sub.split("/")[1];
  const person =
    data.contacts.find((p) => p.id === directId) ??
    data.contacts.find((p) => p.id === data.focus) ??
    data.contacts[0];
  useEffect(() => {
    if (!directory && person && data.focus !== person.id)
      update((d) => {
        d.focus = person.id;
      });
  }, [data.focus, directory, person, update]);
  const asOf = demoNow();
  const won = data.deals.filter(
    (d) => d.stage === "won" && d.close >= new Date(2026, 9, 1).getTime() && d.close <= asOf,
  );
  const priorWon = sum(won.filter((d) => d.close < today - dayMs * 7));
  const growth = priorWon ? Math.round((sum(won) / priorWon - 1) * 100) : 0;
  const openTasks = data.tasks.filter((t) => !t.done && t.t >= today && t.t < today + 7 * dayMs);
  const newToday = data.contacts.filter((c) => c.created >= today - dayMs).length;
  return (
    <div className="page sales-page">
      <PageHeader
        title={directory ? "Client Directory" : "Client Information"}
        back={directory ? "/clivo/overview" : "/clivo/contacts/directory"}
        metrics={
          <div className="s-metrics">
            <Metric
              icon="barChart"
              label={"Won from " + won.length + " deals"}
              detail="this quarter"
              flag={(growth >= 0 ? "+" : "") + growth + "% week"}
              tone="lemon"
            >
              <NumberReveal value={sum(won)} format={cash} />
            </Metric>
            <Metric
              icon="user"
              label="New contacts"
              detail="this week"
              flag={"+" + newToday + " today"}
              tone="blue"
            >
              +
              <NumberReveal
                value={data.contacts.filter((c) => c.created >= today - dayMs * 7).length}
              />
            </Metric>
            <Metric
              icon="calendar"
              label="Open tasks"
              detail="this week"
              flag={"+" + openTasks.filter((t) => t.t < today + dayMs).length + " today"}
            >
              +<NumberReveal value={openTasks.length} />
            </Metric>
          </div>
        }
      />
      <Tabs
        active={directory ? "/clivo/contacts/directory" : "/clivo/contacts/profile"}
        items={[
          { label: "Profile", href: "/clivo/contacts/profile" },
          { label: "Directory", href: "/clivo/contacts/directory", count: data.contacts.length },
        ]}
      />
      {directory || !person ? <Directory /> : <ContactProfile key={person.id} person={person} />}
    </div>
  );
}

function Directory() {
  const { data, go, open, query, replaceQuery } = useCRM();
  const status = query.get("status") || "all";
  const sort = query.get("sort") || "last";
  const search = (query.get("q") ?? "").trim().toLowerCase();
  const rows = data.contacts
    .map((p) => ({
      person: p,
      name: fullName(p),
      company: companyName(data, p.account),
      value: sum(data.deals.filter((d) => isOpen(d) && d.contact === p.id)),
    }))
    .filter(
      ({ person: p, name, company }) =>
        (status === "all" || p.status === status) &&
        [name, company, p.title, p.city, p.email].some((s) => s.toLowerCase().includes(search)),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "company"
          ? a.company.localeCompare(b.company)
          : sort === "value"
            ? b.value - a.value
            : b.person.seen - a.person.seen,
    );
  const setSort = (key: string) => replaceQuery({ sort: key === "last" ? null : key });
  return (
    <section className="card">
      <div className="s-toolbar">
        <Search placeholder="Search name, company, email" />
        <div className="s-chips" role="group" aria-label="Status">
          {["all", "customer", "prospect", "lead"].map((s) => (
            <Chip
              key={s}
              active={s === status}
              value={s === "all" ? "Everyone" : titleCase(s) + "s"}
              count={
                s === "all"
                  ? data.contacts.length
                  : data.contacts.filter((p) => p.status === s).length
              }
              onClick={() => replaceQuery({ status: s === "all" ? null : s })}
            />
          ))}
        </div>
        <i className="s-flex-spacer" />
        <Action
          icon="download"
          onClick={() =>
            downloadRows(
              "clivo-contacts",
              ["Name", "Title", "Company", "Email", "Phone", "Status"],
              rows.map(({ person: p, name, company }) => [
                name,
                p.title,
                company,
                p.email,
                p.phone,
                p.status,
              ]),
            )
          }
        >
          Export
        </Action>
        <Action primary icon="userPlus" onClick={() => open("new-contact")}>
          New contact
        </Action>
      </div>
      <div className="s-table-wrap">
        <table className="s-table">
          <thead>
            <tr>
              <Column label="Name" sortKey="name" current={sort} onSort={setSort} ascending />
              <Column label="Company" sortKey="company" current={sort} onSort={setSort} ascending />
              <Column label="Status" />
              <Column label="Owner" />
              <Column label="Open deals" numeric sortKey="value" current={sort} onSort={setSort} />
              <Column
                label="Last contacted"
                numeric
                sortKey="last"
                current={sort}
                onSort={setSort}
              />
              <th>
                <span className="s-visually-hidden">Star</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ person: p, name, company, value }) => (
              <tr key={p.id} onClick={() => go("contacts/profile/" + p.id)}>
                <td className="s-main">
                  <PersonCell
                    name={name}
                    caption={p.title}
                    src={p.photo}
                    href={"contacts/profile/" + p.id}
                  />
                </td>
                <td className="s-sub">{company}</td>
                <td className="s-mobile-tag">
                  <Tag
                    tone={
                      p.status === "customer" ? "good" : p.status === "prospect" ? "info" : "plain"
                    }
                  >
                    {titleCase(p.status)}
                  </Tag>
                </td>
                <td>
                  <Owner id={p.owner} />
                </td>
                <td className="right s-end">{value ? compact(value) : "—"}</td>
                <td className="right s-muted">{lastTouch(p.seen)}</td>
                <td>
                  <MarkStar kind="contacts" id={p.id} name={name} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <Empty
          title={`No one matches “${query.get("q") || status}”`}
          detail="Try a company name, or show everyone."
        >
          <Action onClick={() => replaceQuery({ q: null, status: null })}>Show everyone</Action>
        </Empty>
      )}
    </section>
  );
}
