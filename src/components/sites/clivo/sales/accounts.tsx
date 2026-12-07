"use client";

import { useCRM } from "../crm";
import { Avatar, Icon, PageHeader } from "../ui";
import {
  cash,
  compact,
  downloadRows,
  fullName,
  health,
  isOpen,
  lastTouch,
  shortDate,
  sum,
  titleCase,
  type Company,
} from "./model";
import {
  Action,
  Chip,
  Column,
  DealTile,
  Empty,
  Health,
  MarkStar,
  Metric,
  NumberReveal,
  Owner,
  PersonCell,
  SalesLink,
  Search,
  SectionTitle,
  Tag,
} from "./parts";

export function Accounts() {
  const { data, sub } = useCRM();
  const selected = data.accounts.find((a) => a.id === sub);
  return selected ? <CompanyPage company={selected} /> : <CompanyDirectory />;
}

function CompanyDirectory() {
  const { data, go, query, replaceQuery, open } = useCRM();
  const search = (query.get("q") || "").trim().toLowerCase();
  const industryFilter = query.get("industry") || "all";
  const sort = query.get("sort") || "pipe";
  const stats = data.accounts.map((company) => {
    const deals = data.deals.filter((d) => d.account === company.id);
    return {
      company,
      won: sum(deals.filter((d) => d.stage === "won")),
      pipe: sum(deals.filter(isOpen)),
      health: health(data, company.id),
    };
  });
  const industryCounts = new Map<string, number>();
  for (const a of data.accounts)
    industryCounts.set(a.industry, (industryCounts.get(a.industry) ?? 0) + 1);
  const industries = [...industryCounts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5);
  const rows = stats
    .filter(
      ({ company: c }) =>
        (industryFilter === "all" || c.industry === industryFilter) &&
        [c.name, c.city, c.industry].some((s) => s.toLowerCase().includes(search)),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.company.name.localeCompare(b.company.name)
        : sort === "health"
          ? b.health - a.health
          : sort === "won"
            ? b.won - a.won
            : b.pipe - a.pipe,
    );
  const reset = () => replaceQuery({ industry: null, q: null });
  const setSort = (key: string) => replaceQuery({ sort: key === "pipe" ? null : key });
  return (
    <div className="page sales-page">
      <PageHeader
        title="Accounts"
        back="/clivo/overview"
        metrics={
          <div className="s-metrics">
            <Metric icon="building" label="Companies" detail="you sell to">
              <NumberReveal value={data.accounts.length} />
            </Metric>
            <Metric icon="award" label="Won with them" detail="to date">
              <NumberReveal
                value={sum(data.deals.filter((d) => d.stage === "won"))}
                format={compact}
              />
            </Metric>
            <Metric icon="funnel" label="Open" detail="pipeline">
              <NumberReveal value={sum(data.deals.filter(isOpen))} format={compact} />
            </Metric>
          </div>
        }
      />
      <section className="card">
        <div className="s-toolbar">
          <Search placeholder="Search company, industry, city" />
          <div className="s-chips" role="group" aria-label="Industry">
            <Chip
              active={industryFilter === "all"}
              value="All"
              count={data.accounts.length}
              onClick={() => replaceQuery({ industry: null })}
            />
            {industries.map(([name]) => (
              <Chip
                key={name}
                active={industryFilter === name}
                value={name}
                onClick={() => replaceQuery({ industry: name })}
              />
            ))}
          </div>
          <i className="s-flex-spacer" />
          <Action
            icon="download"
            onClick={() =>
              downloadRows(
                "clivo-accounts",
                ["Company", "Industry", "City", "Sites", "Won", "Open pipeline", "Health"],
                rows.map(({ company: a, won, pipe, health: h }) => [
                  a.name,
                  a.industry,
                  a.city,
                  a.sites,
                  won,
                  pipe,
                  h,
                ]),
              )
            }
          >
            Export
          </Action>
          <Action icon="plus" primary onClick={() => open("new-account")}>
            New company
          </Action>
        </div>
        <div className="s-table-wrap">
          <table className="s-table">
            <thead>
              <tr>
                <Column label="Company" sortKey="name" current={sort} ascending onSort={setSort} />
                <Column label="Industry" />
                <Column label="Owner" />
                <Column label="Won" sortKey="won" current={sort} numeric onSort={setSort} />
                <Column label="Pipeline" sortKey="pipe" current={sort} numeric onSort={setSort} />
                <Column label="Health" sortKey="health" current={sort} onSort={setSort} />
                <th>
                  <span className="s-visually-hidden">Star</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ company: c, won, pipe, health: h }) => (
                <tr key={c.id} onClick={() => go("accounts/" + c.id)}>
                  <td className="s-main">
                    <PersonCell
                      name={c.name}
                      href={"accounts/" + c.id}
                      caption={c.city + " · " + c.sites + (c.sites === 1 ? " site" : " sites")}
                      mono
                    />
                  </td>
                  <td className="s-sub">{c.industry}</td>
                  <td>
                    <Owner id={c.owner} />
                  </td>
                  <td className="right">{won ? compact(won) : "—"}</td>
                  <td className="right s-end">{pipe ? compact(pipe) : "—"}</td>
                  <td className="s-mobile-tag s-health-column">
                    <Health value={h} />
                  </td>
                  <td>
                    <MarkStar kind="accounts" id={c.id} name={c.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <Empty
            icon="building"
            title={`No company matches “${query.get("q") || industryFilter}”`}
            detail="Try another name, or show every industry."
          >
            <Action onClick={reset}>Show all</Action>
          </Empty>
        )}
      </section>
    </div>
  );
}

export function CompanyPage({ company }: { company: Company }) {
  const { data, open } = useCRM();
  const deals = data.deals
    .filter((d) => d.account === company.id)
    .sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || b.created - a.created);
  const won = deals.filter((d) => d.stage === "won");
  const pipeline = deals.filter(isOpen);
  const people = data.contacts.filter((c) => c.account === company.id);
  const invoices = data.invoices
    .filter((i) => i.account === company.id)
    .sort((a, b) => b.issued - a.issued);
  const logs = data.log
    .filter((l) => people.some((p) => p.id === l.contact) || l.body?.includes(company.name))
    .slice(0, 8);
  const score = health(data, company.id);
  return (
    <div className="page sales-page">
      <PageHeader
        title={company.name}
        back="/clivo/accounts"
        description={
          company.industry +
          " · " +
          company.city +
          " · customer since " +
          shortDate(company.since, true)
        }
      >
        <MarkStar kind="accounts" id={company.id} name={company.name} />
        <Action
          icon="userPlus"
          onClick={() => open("new-contact", undefined, { account: company.id })}
        >
          Add person
        </Action>
        <Action
          icon="plus"
          primary
          onClick={() => open("new-deal", undefined, { account: company.id })}
        >
          New deal
        </Action>
      </PageHeader>
      <div className="s-kpis">
        {[
          {
            label: "Won to date",
            value: <NumberReveal value={sum(won)} format={cash} />,
            foot: won.length + " deals won",
            tone: "tone-blue",
          },
          {
            label: "Open pipeline",
            value: <NumberReveal value={sum(pipeline)} format={cash} />,
            foot: pipeline.length + " open deals",
            tone: "tone-lemon",
          },
          {
            label: "Relationship health",
            value: (
              <>
                {score} <small>/ 100</small>
              </>
            ),
            foot: <Health value={score} />,
            tone: "",
          },
          {
            label: "Sites",
            value: company.sites,
            foot: company.employees.toLocaleString("en-US") + " people",
            tone: "tone-ink",
          },
        ].map((k) => (
          <div key={k.label} className={"s-kpi " + k.tone}>
            <span>{k.label}</span>
            <b>{k.value}</b>
            <div>{k.foot}</div>
          </div>
        ))}
      </div>
      <div className="s-company-layout">
        <section className="card">
          <SectionTitle title="Deals" count={deals.length}>
            <SalesLink
              href={"pipeline/list?account=" + company.id}
              label="Open in the pipeline"
              className="s-icon-button"
            >
              <Icon name="arrowUR" size={17} />
            </SalesLink>
          </SectionTitle>
          {deals.length ? (
            <div className="s-company-tiles">
              {deals.slice(0, 9).map((d) => (
                <DealTile key={d.id} deal={d} />
              ))}
            </div>
          ) : (
            <Empty
              title="No deals yet"
              detail={"Start the first one for " + company.name + "."}
              icon="funnel"
            >
              <Action onClick={() => open("new-deal", undefined, { account: company.id })}>
                New deal
              </Action>
            </Empty>
          )}
        </section>
        <aside className="s-company-aside">
          <section className="card s-tinted">
            <SectionTitle title="People" count={people.length} />
            <ul className="s-list">
              {people.map((p) => (
                <li key={p.id}>
                  <SalesLink href={"contacts/profile/" + p.id} className="s-row-link">
                    <PersonCell
                      src={p.photo}
                      name={fullName(p)}
                      caption={p.title + " · " + lastTouch(p.seen)}
                    />
                    <Icon name="chevR" size={15} />
                  </SalesLink>
                </li>
              ))}
            </ul>
            {!people.length && <p>No one here yet</p>}
          </section>
          <section className="card">
            <SectionTitle title="Invoices" count={invoices.length}>
              <SalesLink href="revenue/invoices" label="All invoices" className="s-icon-button">
                <Icon name="arrowUR" size={17} />
              </SalesLink>
            </SectionTitle>
            <ul className="s-list">
              {invoices.slice(0, 4).map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    className="s-row-link"
                    onClick={() => open("invoice", i.id)}
                  >
                    <span className="s-cell-text">
                      <b>{i.num}</b>
                      <small>Due {shortDate(i.due, true)}</small>
                    </span>
                    <strong>{compact(i.amount)}</strong>
                    <Tag
                      tone={i.status === "paid" ? "good" : i.status === "overdue" ? "bad" : "info"}
                    >
                      {titleCase(i.status)}
                    </Tag>
                  </button>
                </li>
              ))}
            </ul>
            {!invoices.length && <p>Nothing billed yet.</p>}
          </section>
          <section className="card">
            <SectionTitle title="Recent activity">
              <SalesLink href="activity" label="All activity" className="s-icon-button">
                <Icon name="arrowUR" size={17} />
              </SalesLink>
            </SectionTitle>
            <ul className="s-list">
              {logs.map((l) => {
                const user = data.team.find((m) => m.id === l.who);
                return (
                  <li key={l.id}>
                    <span className="s-cell">
                      {user && <Avatar name={user.name} src={user.photo} size={28} />}
                      <span className="s-cell-text">
                        <b>{l.title}</b>
                        <small>
                          {lastTouch(l.t)}
                          {l.body && " · " + l.body}
                        </small>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
            {!logs.length && <p>Quiet so far.</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
