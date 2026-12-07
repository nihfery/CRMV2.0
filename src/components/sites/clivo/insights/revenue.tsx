"use client";

import { demoNow, useCRM, type CRMData } from "../crm";
import { Avatar, Dialog, Icon, PageHeader, Tabs } from "../ui";
import { ChartLegend, ProductChart, QuotaRing, WonChart } from "./charts";
import { AnimatedValue, CardHeading, Chip, HeaderStat, Meter, TextPair } from "./components";
import {
  compact,
  demoTime,
  fullDate,
  money,
  products,
  reports,
  saveFile,
  total,
  weighted,
} from "./metrics";

type Invoice = CRMData["invoices"][number];
const statuses = ["open", "overdue", "paid"] as const;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const invoiceSum = (rows: Invoice[]) => rows.reduce((sum, item) => sum + item.amount, 0);

function Forecast() {
  const { data } = useCRM();
  const { monthly, quarter, quarterValue, won, lost, open } = reports(data);
  const kpis = [
    {
      label: "Won this quarter",
      value: quarterValue,
      percent: false,
      sub: quarter.length + " deals",
      color: "blue",
    },
    {
      label: "Against target",
      value: Math.round((quarterValue / Math.max(1, data.target * 3)) * 100),
      percent: true,
      sub: "of " + compact(data.target * 3) + " for the quarter",
    },
    {
      label: "Average deal",
      value: Math.round(total(won) / Math.max(1, won.length)),
      percent: false,
      sub: "won this year",
    },
    {
      label: "Win rate",
      value: Math.round((won.length / Math.max(1, won.length + lost.length)) * 100),
      percent: true,
      sub: won.length + " won · " + lost.length + " lost",
      color: "lemon",
    },
  ];
  const byProduct = Object.entries(products)
    .map(([id, product]) => ({
      ...product,
      value: total(won.filter((deal) => deal.product === id)),
    }))
    .sort((a, b) => b.value - a.value);
  const forecast = Array.from({ length: 6 }, (_, offset) => {
    const start = new Date(2026, 11 + offset, 1);
    const end = new Date(2026, 12 + offset, 1);
    const deals = open.filter((deal) => deal.close >= +start && deal.close < +end);
    return {
      month: start.toLocaleDateString("en-US", { month: "short" }),
      total: total(deals),
      weighted: weighted(deals),
      count: deals.length,
    };
  });
  const largest = Math.max(1, ...forecast.map((month) => month.total));
  return (
    <>
      <div className="in-kpis">
        {kpis.map((item) => (
          <section
            className={"card in-kpi" + (item.color ? " in-signal-" + item.color : "")}
            key={item.label}
          >
            <small>{item.label}</small>
            <b>
              <AnimatedValue value={item.value} format={item.percent ? "percent" : "money"} />
            </b>
            <small>{item.sub}</small>
          </section>
        ))}
      </div>
      <div className="in-revenue-charts">
        <section className="card">
          <CardHeading title="Won against target" detail="Last 12 months">
            <ChartLegend />
          </CardHeading>
          <WonChart
            months={monthly}
            target={data.target}
            height={260}
            label="Won value against the monthly target, last 12 months"
          />
        </section>
        <section className="card">
          <CardHeading title="Won by product" detail="This year" />
          <ProductChart rows={byProduct} />
        </section>
      </div>
      <section className="card">
        <CardHeading title="Forecast by close month" detail="Open deals, weighted by stage odds">
          <ChartLegend forecast alternate="Total" />
        </CardHeading>
        <div className="in-forecast">
          {forecast.map((month) => (
            <div className="in-forecast-row" key={month.month}>
              <small>{month.month}</small>
              <span className="in-forecast-bar">
                <i style={{ width: (month.total / largest) * 100 + "%" }} />
                <i style={{ width: (month.weighted / largest) * 100 + "%" }} />
              </span>
              <span>
                <b>{compact(month.weighted)}</b>
                <small>
                  of {compact(month.total)} · {month.count}
                </small>
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Quotas() {
  const { data } = useCRM();
  const { quota, quarterValue } = reports(data);
  const target = quota.reduce((s, row) => s + row.goal, 0);
  const percent = Math.round((quarterValue / Math.max(1, target)) * 100);
  const largestPipe = Math.max(1, ...quota.map((row) => row.pipeline));
  return (
    <>
      <section className="card in-team-quota">
        <div>
          <small>Team this quarter · 29 days left</small>
          <b>
            <AnimatedValue value={quarterValue} format="money" /> <em>of {compact(target)}</em>
          </b>
        </div>
        <Meter value={percent} color="var(--action)" height={12} />
        <strong>{percent}%</strong>
      </section>
      <div className="in-quota-cards">
        {quota.map((row, index) => (
          <section className="card in-quota-card" key={row.person.id}>
            <header>
              <Avatar name={row.person.name} src={row.person.photo} size={48} />
              <TextPair title={row.person.name} sub={row.person.role} />
              <span className={index === 0 ? "is-first" : ""}>#{index + 1}</span>
            </header>
            <QuotaRing percent={row.percent} />
            <dl className="in-defs">
              <dt>Won</dt>
              <dd>{money(row.actual)}</dd>
              <dt>Quota</dt>
              <dd>{money(row.goal)}</dd>
              <dt>Gap</dt>
              <dd className={row.percent >= 100 ? "in-good" : ""}>
                {row.actual >= row.goal
                  ? "+" + (row.percent - 100) + "% over"
                  : money(row.goal - row.actual)}
              </dd>
            </dl>
            <div className="in-quota-pipe">
              <small>
                Weighted pipeline <b>{compact(row.pipeline)}</b>
              </small>
              <Meter value={(row.pipeline / largestPipe) * 100} color="var(--accent2)" />
            </div>
            <small className="in-muted">
              {row.count} open deals · {row.person.name.split(" ")[0]}
            </small>
          </section>
        ))}
      </div>
    </>
  );
}

function escapeCSV(value: string | number) {
  const cell = String(value);
  return /[",\n\r]/.test(cell) ? '"' + cell.replaceAll('"', '""') + '"' : cell;
}

function Invoices() {
  const { data, replaceQuery, open, query, toast } = useCRM();
  const q = query.get("q") || "";
  const status = query.get("status") || "all";
  const account = (id: string) => data.accounts.find((item) => item.id === id)?.name ?? "";
  const rows = data.invoices.filter(
    (row) =>
      (status === "all" || row.status === status) &&
      (row.num + " " + account(row.account)).toLowerCase().includes(q.trim().toLowerCase()),
  );
  const statusRows = (wanted: string) => data.invoices.filter((row) => row.status === wanted);
  const navigate = replaceQuery;
  const download = () => {
    const csv = [
      ["Number", "Company", "Amount", "Issued", "Due", "Status"],
      ...rows.map((row) => [
        row.num,
        account(row.account),
        row.amount,
        fullDate(row.issued),
        fullDate(row.due),
        row.status,
      ]),
    ];
    saveFile(
      "clivo-invoices.csv",
      csv.map((line) => line.map(escapeCSV).join(",")).join("\n") + "\n",
      "text/csv;charset=utf-8",
    );
    toast("Invoices exported");
  };
  return (
    <>
      <div className="in-invoice-totals">
        {statuses.map((key) => {
          const invoices = statusRows(key);
          return (
            <button
              type="button"
              key={key}
              className={"card in-invoice-total in-invoice-" + key}
              aria-pressed={status === key}
              onClick={() => navigate({ status: status === key ? "" : key })}
            >
              <small>
                {upper(key)} · {invoices.length}
              </small>
              <b>
                <AnimatedValue value={invoiceSum(invoices)} format="money" />
              </b>
            </button>
          );
        })}
      </div>
      <section className="card">
        <div className="in-invoice-toolbar">
          <label className="in-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search number or company"
              aria-label="Search number or company"
              value={q}
              onChange={(e) => navigate({ q: e.target.value })}
            />
          </label>
          <div className="in-chips">
            {["all", ...statuses].map((key) => (
              <Chip
                key={key}
                label={upper(key)}
                count={key === "all" ? data.invoices.length : statusRows(key).length}
                active={status === key}
                onClick={() => navigate({ status: key === "all" ? "" : key })}
              />
            ))}
          </div>
          <button type="button" className="btn in-export" onClick={download}>
            <Icon name="download" size={16} />
            Export
          </button>
        </div>
        {rows.length ? (
          <div className="in-table-wrap">
            <table className="in-invoice-table">
              <thead>
                <tr>
                  {["Invoice", "Company", "Issued", "Due", "Amount", "Status"].map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    tabIndex={0}
                    onClick={() => open("invoice", row.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        open("invoice", row.id);
                      }
                    }}
                  >
                    <td>
                      <span className="in-invoice-id">
                        <span>
                          <Icon name="receipt" size={17} />
                        </span>
                        <TextPair
                          title={row.num}
                          sub={data.deals.find((deal) => deal.id === row.deal)?.name}
                        />
                      </span>
                    </td>
                    <td>{account(row.account)}</td>
                    <td>{fullDate(row.issued)}</td>
                    <td>{fullDate(row.due)}</td>
                    <td>{money(row.amount)}</td>
                    <td>
                      <span className={"in-invoice-status status-" + row.status}>
                        {upper(row.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="in-empty">
            <Icon name="receipt" size={30} />
            <h3>{status === "overdue" && !q ? "Nothing overdue" : "No invoices match"}</h3>
            <p>
              {status === "overdue" && !q
                ? "Every client has paid on time."
                : "Try another number, or show every invoice."}
            </p>
            <button className="btn" type="button" onClick={() => navigate({ q: "", status: "" })}>
              Show all
            </button>
          </div>
        )}
      </section>
    </>
  );
}

export function Revenue() {
  const { data, sub } = useCRM();
  const view = sub === "invoices" || sub === "quotas" ? sub : "forecast";
  const { quarterValue } = reports(data);
  const pending = data.invoices.filter((invoice) => invoice.status !== "paid");
  const late = pending.filter((invoice) => invoice.status === "overdue");
  const tabs = [
    { label: "Forecast", href: "/clivo/revenue/forecast" },
    { label: "Invoices", href: "/clivo/revenue/invoices", count: pending.length },
    { label: "Quotas", href: "/clivo/revenue/quotas" },
  ];
  return (
    <div className="page in-page">
      <PageHeader
        title="Revenue"
        back="/clivo/overview"
        metrics={
          <div className="in-head-stats">
            <HeaderStat icon="award" value={<AnimatedValue value={quarterValue} format="money" />}>
              Won this
              <br />
              quarter
            </HeaderStat>
            <HeaderStat
              icon="receipt"
              value={compact(invoiceSum(pending))}
              flag={late.length ? late.length + " late" : undefined}
              flagTone="lemon"
            >
              Waiting to
              <br />
              be paid
            </HeaderStat>
          </div>
        }
      />
      <Tabs items={tabs} active={"/clivo/revenue/" + view} />
      <div key={view} className="in-tab-content">
        {view === "invoices" ? <Invoices /> : view === "quotas" ? <Quotas /> : <Forecast />}
      </div>
    </div>
  );
}

export function InvoiceDialog({ id }: { id: string }) {
  const { data, update, close, toast } = useCRM();
  const invoice = data.invoices.find((item) => item.id === id);
  if (!invoice) return null;
  const company = data.accounts.find((item) => item.id === invoice.account)?.name ?? "";
  const deal = data.deals.find((item) => item.id === invoice.deal);
  const paid = invoice.status === "paid";
  const firstLine = Math.round(invoice.amount * 0.82);
  const payment = () => {
    let activityId = "";
    update((draft) => {
      const row = draft.invoices.find((item) => item.id === id);
      if (!row || row.status === "paid") return;
      row.status = "paid";
      row.paidAt = demoNow();
      activityId = "l" + ++draft.seq;
      draft.log.unshift({
        id: activityId,
        kind: "invoice",
        title: "Invoice " + row.num + " paid",
        body: money(row.amount) + " · " + company,
        t: row.paidAt,
        who: draft.me,
      });
    });
    toast(invoice.num + " marked paid", () => {
      update((draft) => {
        const row = draft.invoices.find((item) => item.id === id);
        if (!row || row.status !== "paid") return;
        row.status = invoice.status;
        row.paidAt = invoice.paidAt;
        draft.log = draft.log.filter((entry) => entry.id !== activityId);
      });
    });
  };
  const reminder = () => {
    update((draft) => {
      draft.log.unshift({
        id: "l" + ++draft.seq,
        kind: "invoice",
        title: "Reminder sent · " + invoice.num,
        body: company,
        t: demoNow(),
        who: draft.me,
      });
    });
    toast("Reminder sent to " + company);
  };
  const download = () => {
    saveFile(
      invoice.num + ".txt",
      [
        invoice.num,
        company,
        money(invoice.amount),
        "Paid " + fullDate(invoice.paidAt ?? demoTime),
        "",
      ].join("\n"),
      "text/plain;charset=utf-8",
    );
    toast("Receipt downloaded");
  };
  const footer = (
    <>
      <button type="button" className="btn btn--ghost in-footer-close" onClick={close}>
        Close
      </button>
      {paid ? (
        <button type="button" className="btn" onClick={download}>
          <Icon name="download" size={16} />
          Download
        </button>
      ) : (
        <>
          <button type="button" className="btn" onClick={reminder}>
            <Icon name="send" size={16} />
            Send reminder
          </button>
          <button type="button" className="btn btn--primary" onClick={payment}>
            <Icon name="check" size={16} />
            Mark paid
          </button>
        </>
      )}
    </>
  );
  return (
    <Dialog
      drawer
      title={"Invoice " + invoice.num}
      description={company + " · " + money(invoice.amount)}
      footer={footer}
    >
      <article className="in-invoice-paper">
        {paid && <b className="in-paid-stamp">Paid</b>}
        <header>
          <span>
            <Icon name="logo" size={20} />
          </span>
          <TextPair title="Northlight Solar Co." sub="1200 R Street, Sacramento" />
        </header>
        <dl className="in-defs">
          <dt>Bill to</dt>
          <dd>{company}</dd>
          <dt>Issued</dt>
          <dd>{fullDate(invoice.issued)}</dd>
          <dt>Due</dt>
          <dd>{fullDate(invoice.due)}</dd>
          {paid && (
            <>
              <dt>Paid</dt>
              <dd>{fullDate(invoice.paidAt ?? demoTime)}</dd>
            </>
          )}
        </dl>
        <div className="in-invoice-lines">
          <p>
            <span>
              {deal
                ? (products[deal.product]?.label ?? deal.name) +
                  (deal.kw ? " · " + deal.kw + " kW" : "")
                : "Installation"}
            </span>
            <b>{money(firstLine)}</b>
          </p>
          <p>
            <span>Design, permits &amp; commissioning</span>
            <b>{money(invoice.amount - firstLine)}</b>
          </p>
        </div>
        <footer>
          <span>Total</span>
          <b>{money(invoice.amount)}</b>
        </footer>
      </article>
    </Dialog>
  );
}
