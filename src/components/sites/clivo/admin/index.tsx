"use client";

import { useCRM } from "../crm";
import { subsections } from "../routes";
import { PageHeader, Tabs } from "../ui";
import { Help } from "./help";
import { Settings } from "./settings";
import { DataPage } from "./data-page";
import "./admin.css";

export function AdminPage() {
  const { page, sub, data } = useCRM();
  const active = sub.split("/")[0] || subsections[page][0][0];
  const title =
    page === "settings"
      ? "Settings"
      : page === "help"
        ? "Help"
        : (subsections.data.find(([key]) => key === active)?.[1] ?? "Data health");
  const copy: Record<string, string> = {
    Settings: "Your details, how you sign in, what we tell you, how Clivo looks, and your data.",
    Help: "Answers to the usual questions, and a person when they don’t cover it.",
    "Data health":
      "Clean records make honest reports: merge copies, fill gaps, and call the people going quiet.",
    Import: "Bring leads in from a spreadsheet. Each row becomes a lead you own.",
    Integrations: "The tools Clivo keeps in sync with your records.",
  };
  return (
    <div className="page admin-page">
      <PageHeader title={title} description={copy[title]} />
      <Tabs
        active={active}
        items={subsections[page].map(([id, label]) => ({
          label,
          href: page + "/" + id,
          count:
            page === "data" && id === "records"
              ? data.dupes.length
              : page === "data" && id === "integrations"
                ? data.integrations.filter((i) => i.on).length
                : undefined,
        }))}
      />
      <div key={active} className="admin-section">
        {page === "help" ? (
          <Help section={active} />
        ) : page === "settings" ? (
          <Settings section={active} />
        ) : (
          <DataPage section={active} />
        )}
      </div>
    </div>
  );
}
