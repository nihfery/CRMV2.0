"use client";

import { useCRM, type CRMData } from "../crm";
import { setTaskDone } from "../sales/model";
import { Avatar, Icon, PageHeader } from "../ui";
import { ChartLegend, WonChart } from "./charts";
import {
  AnimatedValue,
  CardHeading,
  Check,
  InsightLink,
  Meter,
  RoundAction,
  TextPair,
  ToneIcon,
} from "./components";
import {
  activityIcons,
  compact,
  dayMs,
  demoDay,
  money,
  products,
  relative,
  reports,
  shortDate,
  stages,
  taskIcons,
  time,
  total,
  weighted,
} from "./metrics";

function Agenda() {
  const { data, update, open, go } = useCRM();
  const start = demoDay.getTime();
  const all = [...data.tasks].sort((a, b) => a.t - b.t);
  const today = all.filter((task) => task.t >= start && task.t < start + dayMs);
  const tomorrow = all.filter((task) => task.t >= start + dayMs && task.t < start + 2 * dayMs);
  const tasks = (items: CRMData["tasks"]) => (
    <ul className="in-agenda-list">
      {items.map((task) => {
        const contact = data.contacts.find((item) => item.id === task.contact);
        const [icon, hue] = taskIcons[task.kind] ?? taskIcons.todo;
        return (
          <li className={task.done ? "is-done" : ""} key={task.id}>
            <ToneIcon name={icon} hue={hue} />
            <TextPair
              title={task.title}
              sub={time(task.t) + (contact ? " · " + contact.first + " " + contact.last : "")}
            />
            <Check
              label={"Done: " + task.title}
              checked={task.done}
              onClick={() => update((draft) => setTaskDone(draft, task.id))}
            />
          </li>
        );
      })}
    </ul>
  );
  return (
    <section className="card in-agenda">
      <CardHeading title="Today" detail={today.filter((task) => !task.done).length + " to go"}>
        <RoundAction icon="plus" label="Schedule something" onClick={() => open("new-task")} />
        <RoundAction label="Open the calendar" onClick={() => go("/clivo/calendar")} />
      </CardHeading>
      {tasks(today)}
      {!today.length && <p className="in-muted">Nothing scheduled for today.</p>}
      {tomorrow.length > 0 && (
        <>
          <h3 className="in-section-label">Tomorrow</h3>
          {tasks(tomorrow)}
        </>
      )}
    </section>
  );
}

function ActivityAndInbox() {
  const { data, go } = useCRM();
  const log = [...data.log].sort((a, b) => b.t - a.t).slice(0, 6);
  const inbox = data.threads.filter((thread) => thread.folder === "inbox");
  const recent = [...inbox]
    .sort((a, b) => (b.msgs.at(-1)?.t ?? 0) - (a.msgs.at(-1)?.t ?? 0))
    .slice(0, 4);
  return (
    <div className="in-row in-row-feed">
      <section className="card">
        <CardHeading title="Latest activity">
          <RoundAction label="Open activity" onClick={() => go("/clivo/activity")} />
        </CardHeading>
        <ul className="in-feed-list">
          {log.map((entry) => {
            const person = data.team.find((member) => member.id === entry.who);
            return (
              <li key={entry.id}>
                <span className={"in-feed-icon in-feed-" + entry.kind}>
                  <Icon name={activityIcons[entry.kind] ?? "activity"} size={16} />
                </span>
                <TextPair title={entry.title} sub={entry.body} />
                <span className="in-feed-author">
                  {person && <Avatar name={person.name} src={person.photo} size={28} />}
                  <small>{relative(entry.t)}</small>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="card">
        <CardHeading
          title="Inbox"
          detail={inbox.filter((thread) => thread.unread).length + " unread"}
        >
          <RoundAction label="Open the inbox" onClick={() => go("/clivo/inbox")} />
        </CardHeading>
        <ul className="in-mail-preview">
          {recent.map((thread) => {
            const contact = data.contacts.find((item) => item.id === thread.contact);
            const name = contact ? contact.first + " " + contact.last : thread.subject;
            const message = thread.msgs.at(-1);
            return (
              <li key={thread.id}>
                <InsightLink
                  path={"inbox?t=" + thread.id}
                  className={thread.unread ? "is-unread" : undefined}
                >
                  <Avatar src={contact?.photo} name={name} size={38} />
                  <span className="in-text-pair">
                    <b>{name}</b>
                    <small>{thread.subject}</small>
                    <span className="in-mail-blurb">{message?.body}</span>
                  </span>
                  <small className="in-mail-time">{message && relative(message.t)}</small>
                </InsightLink>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function Overview() {
  const { data, open, go, query, replaceQuery } = useCRM();
  const { quarterValue, quota, quarter, open: pipeline, won, lost, monthly } = reports(data);
  const recent = new Date(2026, 5, 3).getTime();
  const won6 = won.filter((deal) => deal.close >= recent).length;
  const closed6 = won6 + lost.filter((deal) => deal.close >= recent).length;
  const current = quota.find((row) => row.person.id === data.me);
  const count = query.get("range") === "6" ? 6 : 12;
  const months = monthly.slice(-count);
  const stageTotals = stages.map((stage) => {
    const deals = pipeline.filter((deal) => deal.stage === stage.id);
    return { ...stage, count: deals.length, value: total(deals) };
  });
  const largest = Math.max(1, ...stageTotals.map((stage) => stage.value));
  const closing = [...pipeline].sort((a, b) => a.close - b.close).slice(0, 6);
  const tiles = [
    {
      title: "Won this quarter",
      value: quarterValue,
      label: quarter.length + " deals since Oct 1",
      icon: "award",
      path: "revenue",
      tone: "blue",
      currency: true,
    },
    {
      title: "Weighted pipeline",
      value: weighted(pipeline),
      label: pipeline.length + " open deals · " + compact(total(pipeline)) + " total",
      icon: "funnel",
      path: "pipeline",
      tone: "teal",
      currency: true,
    },
    {
      title: "Win rate, 6 months",
      value: closed6 ? Math.round((won6 / closed6) * 100) : 0,
      label: won6 + " won of " + closed6 + " closed",
      icon: "target",
      path: "revenue/forecast",
      tone: "ink",
      currency: false,
    },
    {
      title: "Your quota",
      value: current?.percent ?? 0,
      label: money(current?.actual ?? 0) + " of " + compact(current?.goal ?? 0) + " this quarter",
      icon: "trendUp",
      path: "revenue/quotas",
      tone: "lemon",
      currency: false,
    },
  ];
  return (
    <div className="page in-page">
      <PageHeader
        title={"Good morning, " + (data.profile.name.split(" ")[0] || "Maya")}
        eyebrow="Thursday, December 3"
        description="Here is where the quarter stands and what is on today."
      >
        <button type="button" className="btn" onClick={() => open("new-task")}>
          <Icon name="calendar" size={16} />
          Schedule
        </button>
        <button type="button" className="btn btn--primary" onClick={() => open("new-deal")}>
          <Icon name="plus" size={16} />
          New deal
        </button>
      </PageHeader>
      <div className="in-signals">
        {tiles.map((tile) => (
          <InsightLink
            path={tile.path}
            key={tile.path}
            className={"in-signal in-signal-" + tile.tone}
          >
            <span className="in-signal-top">
              {tile.title}
              <span>
                <Icon name="arrowUR" size={16} />
              </span>
            </span>
            <b>
              <AnimatedValue value={tile.value} format={tile.currency ? "money" : "percent"} />
            </b>
            <small>
              <Icon name={tile.icon} size={15} />
              {tile.label}
            </small>
          </InsightLink>
        ))}
      </div>
      <div className="in-row in-row-top">
        <section className="card">
          <CardHeading
            title="Won against target"
            detail={
              months.filter((month) => month.value > data.target).length +
              " of " +
              count +
              " months over the " +
              compact(data.target) +
              " target"
            }
          >
            <div className="in-range" aria-label="Chart period">
              {[6, 12].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={count === value}
                  onClick={() => replaceQuery({ range: value === 6 ? "6" : null })}
                >
                  {value}M
                </button>
              ))}
            </div>
            <RoundAction label="Open revenue" onClick={() => go("/clivo/revenue")} />
          </CardHeading>
          <div className="in-overview-legend">
            <ChartLegend alternate="Monthly target" />
          </div>
          <WonChart
            key={count}
            months={months}
            target={data.target}
            label={"Won value per month against the " + money(data.target) + " target"}
          />
        </section>
        <Agenda />
      </div>
      <div className="in-row in-row-deals">
        <section className="card">
          <CardHeading title="Closing soonest" detail={closing.length + " deals"}>
            <RoundAction
              label="Open the pipeline list"
              onClick={() => go("/clivo/pipeline/list")}
            />
          </CardHeading>
          {closing.map((deal) => {
            const product = products[deal.product] ?? products.rooftop;
            const stage = stages.find((item) => item.id === deal.stage);
            return (
              <button
                className="in-closing-row"
                type="button"
                onClick={() => open("deal", deal.id)}
                key={deal.id}
              >
                <ToneIcon name={product.icon} hue={product.hue} />
                <TextPair
                  title={deal.name}
                  sub={
                    (data.accounts.find((account) => account.id === deal.account)?.name ?? "") +
                    " · " +
                    shortDate(deal.close)
                  }
                />
                <span className={"in-stage-pill stage-" + deal.stage}>
                  {stage?.label ?? deal.stage}
                </span>
                <strong>{compact(deal.value)}</strong>
              </button>
            );
          })}
        </section>
        <section className="card">
          <CardHeading title="Pipeline by stage" detail={money(total(pipeline))}>
            <RoundAction
              label="Open the pipeline board"
              onClick={() => go("/clivo/pipeline/board")}
            />
          </CardHeading>
          <div className="in-stage-rows">
            {stageTotals.map((stage) => (
              <InsightLink
                key={stage.id}
                path={"pipeline/list?stage=" + stage.id}
                className="in-stage-row"
              >
                <TextPair title={stage.label} sub={stage.count + " deals"} />
                <Meter value={(stage.value / largest) * 100} color={stage.color} height={26} />
                <strong>{compact(stage.value)}</strong>
              </InsightLink>
            ))}
          </div>
        </section>
        <section className="card">
          <CardHeading title="Quota race" detail="this quarter">
            <RoundAction label="Open quotas" onClick={() => go("/clivo/revenue/quotas")} />
          </CardHeading>
          <ol className="in-quota-race">
            {quota.slice(0, 5).map((row, i) => (
              <li key={row.person.id} className={row.person.id === data.me ? "is-me" : ""}>
                <span>{i + 1}</span>
                <Avatar src={row.person.photo} name={row.person.name} size={28} />
                <div>
                  <b>
                    {row.person.name.split(" ")[0]}
                    <small>{row.percent}%</small>
                  </b>
                  <Meter value={row.percent} />
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <ActivityAndInbox />
    </div>
  );
}
