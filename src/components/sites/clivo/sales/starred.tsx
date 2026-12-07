"use client";

import { useCRM } from "../crm";
import { Avatar, Icon, PageHeader, Tabs } from "../ui";
import { cash, companyName, fullName, health, isOpen, lastTouch, stageOf, sum } from "./model";
import { DealTile, Empty, Health, MarkStar, SalesLink, Tag } from "./parts";

export function Starred() {
  const { data, sub } = useCRM();
  const people = data.contacts.filter((p) => p.starred),
    deals = data.deals.filter((d) => d.starred),
    accounts = data.accounts.filter((a) => a.starred);
  const tab = sub === "deals" || sub === "accounts" ? sub : "contacts";
  const tabs = [
    { id: "contacts", label: "People", count: people.length },
    { id: "deals", label: "Deals", count: deals.length },
    { id: "accounts", label: "Companies", count: accounts.length },
  ];
  const count = tabs.find((t) => t.id === tab)?.count;
  const empty =
    tab === "contacts"
      ? [
          "people",
          "Press the star on a client’s profile card and they will wait for you here.",
          "contacts/directory",
          "Open the directory",
        ]
      : tab === "deals"
        ? [
            "deals",
            "Open a deal and press the star in its drawer to pin it here.",
            "pipeline",
            "Open the pipeline",
          ]
        : [
            "companies",
            "Open a company and press the star to keep it here.",
            "accounts",
            "Open accounts",
          ];
  return (
    <div className="page sales-page">
      <PageHeader
        title="Starred"
        description="The people, deals and companies you keep close. Star anything from its card or profile."
      />
      <Tabs
        items={tabs.map((t) => ({ ...t, href: "/clivo/starred/" + t.id }))}
        active={"/clivo/starred/" + tab}
      />
      {!count ? (
        <section className="card">
          <Empty title={"No starred " + empty[0] + " yet"} icon="star" detail={empty[1]}>
            <SalesLink href={empty[2]} className="btn btn--primary">
              {empty[3]}
            </SalesLink>
          </Empty>
        </section>
      ) : (
        <div className="s-star-grid">
          {tab === "contacts" &&
            people.map((p) => {
              const v = sum(data.deals.filter((d) => d.contact === p.id && isOpen(d)));
              return (
                <article key={p.id} className="card s-tinted s-star-card">
                  <MarkStar kind="contacts" id={p.id} name={fullName(p)} />
                  <Avatar src={p.photo} name={fullName(p)} size={80} />
                  <b className="s-star-name">{fullName(p)}</b>
                  <small>{p.title}</small>
                  <span className="s-star-company">{companyName(data, p.account)}</span>
                  <div className="s-star-meta">
                    <span>
                      <small>Open deals</small>
                      <b>{v ? cash(v) : "—"}</b>
                    </span>
                    <span>
                      <small>Last touch</small>
                      <b>{lastTouch(p.seen)}</b>
                    </span>
                  </div>
                  <SalesLink href={"contacts/profile/" + p.id} className="btn btn--primary">
                    Open profile
                  </SalesLink>
                </article>
              );
            })}
          {tab === "deals" &&
            deals.map((d) => (
              <article key={d.id} className="card s-star-deal">
                <DealTile deal={d} />
                <div>
                  <span className="s-cell-text">
                    <b>{companyName(data, d.account)}</b>
                    <small>{data.team.find((m) => m.id === d.owner)?.name}</small>
                  </span>
                  <Tag>{stageOf(d.stage).name}</Tag>
                  <MarkStar kind="deals" id={d.id} name={d.name} />
                </div>
              </article>
            ))}
          {tab === "accounts" &&
            accounts.map((a) => {
              const list = data.deals.filter((d) => d.account === a.id);
              return (
                <article key={a.id} className="card s-star-card">
                  <MarkStar kind="accounts" id={a.id} name={a.name} />
                  <span className="s-star-building">
                    <Icon name="building" size={30} />
                  </span>
                  <b className="s-star-name">{a.name}</b>
                  <small>
                    {a.industry} · {a.city}
                  </small>
                  <div className="s-star-meta">
                    <span>
                      <small>Won to date</small>
                      <b>{cash(sum(list.filter((d) => d.stage === "won")))}</b>
                    </span>
                    <span>
                      <small>Open pipeline</small>
                      <b>{cash(sum(list.filter(isOpen)))}</b>
                    </span>
                  </div>
                  <div className="s-star-health">
                    <small>Health</small>
                    <Health value={health(data, a.id)} />
                  </div>
                  <SalesLink href={"accounts/" + a.id} className="btn">
                    Open company
                  </SalesLink>
                </article>
              );
            })}
        </div>
      )}
    </div>
  );
}
