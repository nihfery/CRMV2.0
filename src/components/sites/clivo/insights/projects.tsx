"use client";

import { useLayoutEffect, useRef } from "react";
import { demoNow, type CRMData, useCRM } from "../crm";
import { Avatar, Dialog, Icon, PageHeader, Tabs } from "../ui";
import { CardHeading, Check, Chip, HeaderStat, Meter, RoundAction, TextPair } from "./components";
import { dayMs, demoDay, demoTime, fullDate, shortDate } from "./metrics";

const phases = ["Design", "Permits", "Install", "Inspection", "Live"];
const tones = ["plain", "sand", "blue", "teal", "lemon"];
type Project = CRMData["projects"][number];
const progress = (project: Project) =>
  Math.round(
    (project.checks.filter((task) => task.done).length / Math.max(1, project.checks.length)) * 100,
  );

function Steps({ active, compact = false }: { active: number; compact?: boolean }) {
  return (
    <ol className={"in-steps" + (compact ? " in-steps-compact" : "")}>
      {phases.map((phase, i) => (
        <li key={phase} className={i < active ? "done" : i === active ? "current" : undefined}>
          <span className="in-step-node">{i < active && <Icon name="check" size={13} />}</span>
          {i < phases.length - 1 && <span className="in-step-connector" />}
          <small>{phase}</small>
        </li>
      ))}
    </ol>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const { data, open } = useCRM();
  const company =
    data.accounts.find((item) => item.id === project.account)?.name ?? project.name.split(" · ")[0];
  const lead = data.team.find((item) => item.id === project.lead);
  const label = project.name.split(" · ").slice(1).join(" · ");
  return (
    <article className="card in-project-card">
      <button
        type="button"
        className="in-project-hit"
        aria-label={"Open " + project.name}
        onClick={() => open("project", project.id)}
      />
      <header>
        <span className={"in-project-badge in-tone-" + tones[project.step]}>
          <Icon name={project.step === 4 ? "check" : "solar"} size={19} />
        </span>
        <TextPair title={company} sub={label} />
        <span className="in-capacity">{project.kw} kW</span>
      </header>
      <Steps active={project.step} compact />
      <div className="in-project-progress">
        <div>
          <small>Checklist · {progress(project)}%</small>
          <Meter value={progress(project)} />
        </div>
        {lead && (
          <>
            <Avatar src={lead.photo} name={lead.name} size={36} />
            <span>
              <small>Lead</small>
              <b>{lead.name.split(" ")[0]}</b>
            </span>
          </>
        )}
      </div>
      <small className="in-project-dates">
        <Icon name="calendar" size={15} />
        {shortDate(project.start)} → {shortDate(project.end)}
      </small>
    </article>
  );
}

function ActiveProjects() {
  const { data, query, replaceQuery } = useCRM();
  const step = query.get("step");
  const current = step == null || step === "" ? -1 : Number(step);
  const filtered =
    current === -1 ? data.projects : data.projects.filter((item) => item.step === current);
  const change = (next: number) => replaceQuery({ step: next === -1 ? null : String(next) });
  return (
    <>
      <div className="in-chips in-project-filters">
        <Chip
          label="All"
          count={data.projects.length}
          active={current === -1}
          onClick={() => change(-1)}
        />
        {phases.map((label, index) => (
          <Chip
            key={label}
            label={label}
            count={data.projects.filter((item) => item.step === index).length}
            active={current === index}
            onClick={() => change(index)}
          />
        ))}
      </div>
      {filtered.length ? (
        <div className="in-projects-grid">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <div className="card in-empty">
          <Icon name="solar" size={28} />
          <h3>Nothing in this step</h3>
          <p>Every install has moved past this step, or not reached it yet.</p>
          <button type="button" className="btn" onClick={() => change(-1)}>
            Show every install
          </button>
        </div>
      )}
    </>
  );
}

function Timeline() {
  const { data, query, replaceQuery, open } = useCRM();
  const scroll = useRef<HTMLDivElement>(null);
  const requested = Number(query.get("w"));
  const offset =
    Number.isFinite(requested) && Math.abs(requested) < 100_000 ? Math.trunc(requested) : 0;
  const first = new Date(Math.min(demoTime, ...data.projects.map((project) => project.start)));
  first.setHours(0, 0, 0, 0);
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7) + offset * 28);
  const start = first.getTime();
  const end = start + 98 * dayMs;
  const weekWidth = 96;
  const width = 14 * weekWidth;
  const translate = (stamp: number) => ((stamp - start) / (7 * dayMs)) * weekWidth;
  const todayX = translate(demoTime);
  useLayoutEffect(() => {
    const el = scroll.current;
    if (el) el.scrollLeft = Math.max(0, todayX - el.clientWidth * 0.4);
  }, [todayX]);
  const projects = data.projects
    .filter((project) => project.end >= start && project.start < end)
    .sort((a, b) => a.start - b.start);
  const due = data.projects.filter(
    (project) => project.step < phases.length - 1 && project.end < +demoDay + 30 * dayMs,
  ).length;
  const change = (w: number) => {
    replaceQuery({ w: w ? String(w) : null });
    if (!w && !offset && scroll.current)
      scroll.current.scrollTo({
        left: Math.max(0, todayX - scroll.current.clientWidth * 0.4),
        behavior: "smooth",
      });
  };
  return (
    <section className="card in-timeline">
      <CardHeading
        title="Install timeline"
        detail={shortDate(start) + " – " + shortDate(end - dayMs)}
      >
        <RoundAction icon="chevL" label="Earlier" onClick={() => change(offset - 1)} />
        <button type="button" className="btn in-small-button" onClick={() => change(0)}>
          Today
        </button>
        <RoundAction icon="chevR" label="Later" onClick={() => change(offset + 1)} />
      </CardHeading>
      <div className="in-timeline-legend">
        {phases.map((phase, index) => (
          <span key={phase}>
            <i className={"in-tone-" + tones[index]} />
            {phase}
          </span>
        ))}
      </div>
      {projects.length ? (
        <div className="in-timeline-frame">
          <div className="in-timeline-names">
            <div>Install</div>
            {projects.map((project) => (
              <button key={project.id} type="button" onClick={() => open("project", project.id)}>
                <b>{project.name.split(" · ")[0]}</b>
                <small>
                  {project.kw} kW · {phases[project.step]}
                </small>
              </button>
            ))}
          </div>
          <div className="in-timeline-scroll" ref={scroll}>
            <div className="in-timeline-grid" style={{ width }}>
              <div className="in-week-labels">
                {Array.from({ length: 14 }, (_, i) => {
                  const week = start + i * 7 * dayMs;
                  const now = demoDay.getTime();
                  return (
                    <span
                      key={week}
                      className={week <= now && now < week + 7 * dayMs ? "is-current" : ""}
                    >
                      {shortDate(week)}
                    </span>
                  );
                })}
              </div>
              {projects.map((project) => {
                const x = Math.max(0, translate(project.start));
                const last = Math.min(width, translate(project.end));
                return (
                  <div className="in-timeline-lane" key={project.id}>
                    {last > x && (
                      <button
                        type="button"
                        aria-label={
                          project.name +
                          ": " +
                          fullDate(project.start) +
                          " to " +
                          fullDate(project.end) +
                          ", " +
                          phases[project.step]
                        }
                        className={"in-timeline-bar in-tone-" + tones[project.step]}
                        style={{ left: x, width: Math.min(width - x, Math.max(26, last - x)) }}
                        onClick={() => open("project", project.id)}
                      >
                        <i style={{ width: progress(project) + "%" }} />
                        <span>{phases[project.step]}</span>
                      </button>
                    )}
                  </div>
                );
              })}
              {demoTime >= start && demoTime < end && (
                <span className="in-today-line" style={{ left: todayX }}>
                  <b>Today</b>
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="in-empty">
          <Icon name="calendar" size={30} />
          <h3>No installs in these weeks</h3>
          <p>Walk back toward today to see the work in progress.</p>
          <button type="button" className="btn" onClick={() => change(0)}>
            Back to today
          </button>
        </div>
      )}
      <p className="in-timeline-note">
        <Icon name="info" size={15} />
        {due} install{due === 1 ? "" : "s"} due to go live in the next 30 days.
      </p>
    </section>
  );
}

export function Projects() {
  const { data, sub } = useCRM();
  const active = data.projects.filter((project) => project.step < 4).length;
  const capacity = data.projects.reduce((sum, project) => sum + project.kw, 0);
  const view = sub === "timeline" ? "timeline" : "active";
  const tabs = [
    { label: "Installs", href: "/clivo/projects/active", count: active },
    { label: "Timeline", href: "/clivo/projects/timeline" },
  ];
  return (
    <div className="page in-page">
      <PageHeader
        title="Install Projects"
        metrics={
          <div className="in-head-stats">
            <HeaderStat icon="solar" value={active} flag={data.projects.length - active + " live"}>
              Being built
              <br />
              right now
            </HeaderStat>
            <HeaderStat
              icon="bolt"
              value={capacity >= 1000 ? (capacity / 1000).toFixed(1) + " MW" : capacity + " kW"}
            >
              Capacity across
              <br />
              every install
            </HeaderStat>
          </div>
        }
      />
      <Tabs items={tabs} active={"/clivo/projects/" + view} />
      <div key={view} className="in-tab-content">
        {view === "timeline" ? <Timeline /> : <ActiveProjects />}
      </div>
    </div>
  );
}

export function ProjectDialog({ id }: { id: string }) {
  const { data, update, go, open, close, toast } = useCRM();
  const project = data.projects.find((item) => item.id === id);
  if (!project) return null;
  const company =
    data.accounts.find((item) => item.id === project.account)?.name ?? project.name.split(" · ")[0];
  const lead = data.team.find((item) => item.id === project.lead)?.name ?? "";
  const product = project.name.split(" · ").slice(1).join(" · ");
  const checkItem = (key: string) =>
    update((draft) => {
      const check = draft.projects
        .find((item) => item.id === id)
        ?.checks.find((check) => check.id === key);
      if (check) check.done = !check.done;
    });
  const advance = () => {
    const next = project.step + 1;
    update((draft) => {
      const saved = draft.projects.find((item) => item.id === id);
      if (!saved || saved.step !== project.step || next > 4) return;
      saved.step = next;
      for (const task of saved.checks) {
        if (Number(task.id.split("-")[0]) < next) task.done = true;
      }
      draft.log.unshift({
        id: "l" + ++draft.seq,
        kind: "project",
        title: phases[next] + " · " + saved.name,
        who: saved.lead,
        t: demoNow(),
      });
    });
    toast(company + " moved to " + phases[next]);
  };
  const footer = (
    <>
      <button type="button" className="btn" onClick={() => open("deal", project.deal)}>
        Open deal
      </button>
      <button
        type="button"
        className="btn btn--primary"
        onClick={() => {
          close();
          go("/clivo/accounts/" + project.account);
        }}
      >
        Company
      </button>
    </>
  );
  return (
    <Dialog drawer title={company} description={product + " · lead " + lead} footer={footer}>
      <div className="in-project-detail">
        <div className="in-project-stats">
          {[
            ["Size", project.kw + " kW"],
            ["Checklist", progress(project) + "%"],
            ["Go-live", shortDate(project.end)],
          ].map(([key, val]) => (
            <div key={key}>
              <small>{key}</small>
              <b>{val}</b>
            </div>
          ))}
        </div>
        <Steps active={project.step} />
        {project.step < 4 ? (
          <button type="button" className="btn btn--primary in-advance" onClick={advance}>
            Advance to {phases[project.step + 1]}
            <Icon name="arrowR" size={16} />
          </button>
        ) : (
          <p className="in-project-live">
            <Icon name="check" size={16} />
            Live — generating since {shortDate(project.end)}
          </p>
        )}
        {phases.map((phase, index) => (
          <div key={phase}>
            <h3 className="in-section-label">
              {phase}
              {project.step > index ? " · done" : project.step === index ? " · now" : ""}
            </h3>
            <ul className="in-checklist">
              {project.checks
                .filter((task) => Number(task.id.split("-")[0]) === index)
                .map((task) => (
                  <li key={task.id} className={task.done ? "done" : undefined}>
                    <Check
                      checked={task.done}
                      label={task.label}
                      onClick={() => checkItem(task.id)}
                    />
                    <span>{task.label}</span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </Dialog>
  );
}
