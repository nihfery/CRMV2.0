"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { demoNow, useCRM } from "../crm";
import { Dialog, Icon } from "../ui";
import { cash, dayMs, fullName, openStates, products, sources, stageOf, today } from "./model";

type Values = Record<string, string>;
const industries = [
  "Food processing",
  "Warehousing",
  "Manufacturing",
  "Commercial property",
  "Retail property",
  "Hospitality",
  "Education",
  "Clinics",
  "Grocery",
  "Fitness",
  "Brewing",
  "Cold storage",
  "Car dealerships",
];
const dateInput = (time: number) => {
  const date = new Date(time);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};
function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="s-form-field">
      <span>{label}</span>
      {children}
      {error ? (
        <small className="s-error" role="alert">
          {error}
        </small>
      ) : hint ? (
        <small>{hint}</small>
      ) : null}
    </label>
  );
}
export function SalesForm() {
  const { data, dialog, update, close, go, toast } = useCRM();
  const kind = dialog?.kind ?? "new-deal",
    edit = kind.startsWith("edit");
  const entity = kind.split("-")[1];
  const deal = edit ? data.deals.find((d) => d.id === dialog?.id) : undefined;
  const person = edit ? data.contacts.find((c) => c.id === dialog?.id) : undefined;
  const company = edit ? data.accounts.find((a) => a.id === dialog?.id) : undefined;
  const pre = dialog?.params ?? {};
  const account =
    deal?.account ??
    person?.account ??
    pre.account ??
    data.contacts.find((c) => c.id === pre.contact)?.account ??
    data.accounts[0]?.id ??
    "";
  const [v, setValues] = useState<Values>({
    name: deal?.name ?? company?.name ?? "",
    first: person?.first ?? "",
    last: person?.last ?? "",
    title: person?.title ?? "",
    email: person?.email ?? "",
    phone: person?.phone ?? "",
    account,
    contact:
      deal?.contact ?? pre.contact ?? data.contacts.find((c) => c.account === account)?.id ?? "",
    source: person?.sources[0] ?? "web",
    product: deal?.product ?? "rooftop",
    value: deal ? String(deal.value) : "",
    stage: deal?.stage ?? pre.stage ?? "lead",
    close: dateInput(deal?.close ?? today + 45 * dayMs),
    industry: company?.industry ?? industries[0],
    sites: String(company?.sites ?? 1),
    city: company?.city ?? "",
  });
  const [errors, setErrors] = useState<Values>({});
  const ref = useRef<HTMLFormElement>(null);
  const set = (key: string, value: string) =>
    setValues((old) =>
      key === "account"
        ? {
            ...old,
            account: value,
            contact: data.contacts.find((c) => c.account === value)?.id ?? "",
          }
        : { ...old, [key]: value },
    );
  const input = (key: string, label: string, placeholder: string, type = "text", hint?: string) => (
    <Field label={label} error={errors[key]} hint={hint}>
      <input
        name={key}
        value={v[key]}
        type={type}
        placeholder={placeholder}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={!!errors[key]}
        autoFocus={key === "first" || key === "name"}
      />
    </Field>
  );
  const select = (key: string, label: string, options: { value: string; label: string }[]) => (
    <Field label={label} error={errors[key]}>
      <select
        name={key}
        value={v[key]}
        aria-invalid={!!errors[key]}
        onChange={(e) => set(key, e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
  const companyField = select(
    "account",
    "Company",
    data.accounts.map((a) => ({ value: a.id, label: a.name })),
  );
  const view = entity === "account" ? "company" : entity;
  function submit(event: FormEvent) {
    event.preventDefault();
    const err: Values = {};
    const val = Number(v.value.replace(/[$,\s]/g, ""));
    const deadline = new Date(v.close + "T12:00:00").getTime();
    if (entity === "deal") {
      if (v.name.trim().length < 3) err.name = "Give the deal a name of at least 3 letters.";
      if (!v.account) err.account = "Pick the company.";
      if (!v.contact) err.contact = "Pick the person you are talking to.";
      if (!Number.isFinite(val) || val < 500) err.value = "Deals start at $500.";
      if (!Number.isFinite(deadline) || deadline < today)
        err.close = "Pick a close date from today on.";
    } else if (entity === "contact") {
      if (!v.first.trim()) err.first = "A first name, please.";
      if (!v.last.trim()) err.last = "A last name, please.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
        err.email = "That doesn’t look like an email address.";
      else if (
        data.contacts.some(
          (c) => c.id !== person?.id && c.email.toLowerCase() === v.email.trim().toLowerCase(),
        )
      )
        err.email = "Someone already has this email.";
      if (!v.account) err.account = "Pick the company.";
    } else {
      if (v.name.trim().length < 2) err.name = "The company’s name, please.";
      else if (
        data.accounts.some(
          (a) => a.id !== company?.id && a.name.toLowerCase() === v.name.trim().toLowerCase(),
        )
      )
        err.name = "That company is already here.";
      if (!v.city.trim()) err.city = "Which city is it in?";
    }
    if (Object.keys(err).length) {
      setErrors(err);
      ref.current?.querySelector<HTMLElement>('[name="' + Object.keys(err)[0] + '"]')?.focus();
      return;
    }
    const now = demoNow();
    let id = dialog?.id ?? "";
    let message = "",
      destination = "";
    update((d) => {
      if (entity === "deal") {
        const base = {
          name: v.name.trim(),
          account: v.account,
          contact: v.contact,
          product: v.product,
          stage: v.stage,
          value: Math.round(val),
          kw: ["rooftop", "battery", "carport"].includes(v.product) ? Math.round(val / 260) : 0,
          close: deadline,
        };
        const existing = edit ? d.deals.find((x) => x.id === id) : undefined;
        if (existing) Object.assign(existing, base);
        else {
          id = "d" + ++d.seq;
          d.deals.push({
            ...base,
            id,
            created: now,
            team: [d.me],
            owner: d.me,
            starred: false,
            note: "",
          });
        }
        message = base.name + (edit ? " saved" : " added to " + stageOf(v.stage).name);
        d.log.unshift({
          id: "l" + ++d.seq,
          kind: "deal",
          title: (edit ? "Updated deal: " : "New deal: ") + base.name,
          body: cash(val) + " · " + (d.accounts.find((a) => a.id === v.account)?.name ?? ""),
          deal: id,
          contact: v.contact,
          t: now,
          who: d.me,
        });
      } else if (entity === "contact") {
        const base = {
          first: v.first.trim(),
          last: v.last.trim(),
          email: v.email.trim(),
          phone: v.phone.trim(),
          title: v.title.trim() || "Contact",
          account: v.account,
          sources: [v.source],
          city: d.accounts.find((a) => a.id === v.account)?.city ?? "",
        };
        const existing = edit ? d.contacts.find((x) => x.id === id) : undefined;
        if (existing) Object.assign(existing, base);
        else {
          id = "c" + ++d.seq;
          d.contacts.push({
            ...base,
            id,
            status: "lead",
            seen: now,
            owner: d.me,
            created: now,
            starred: false,
            photo: "",
            note: "",
          });
        }
        d.focus = id;
        destination = "contacts/profile/" + id;
        message = fullName(base) + (edit ? " saved" : " added");
        d.log.unshift({
          id: "l" + ++d.seq,
          kind: "contact",
          title: (edit ? "Updated contact: " : "New lead: ") + fullName(base),
          body:
            sources[v.source].name +
            " · " +
            (d.accounts.find((a) => a.id === v.account)?.name ?? ""),
          contact: id,
          deal: "",
          t: now,
          who: d.me,
        });
      } else {
        const base = {
          name: v.name.trim(),
          industry: v.industry,
          sites: Math.max(1, Math.round(Number(v.sites)) || 1),
          city: v.city.trim(),
        };
        const existing = edit ? d.accounts.find((x) => x.id === id) : undefined;
        if (existing) Object.assign(existing, base);
        else {
          id = "a" + ++d.seq;
          d.accounts.push({
            ...base,
            id,
            owner: d.me,
            employees: 0,
            since: now,
            starred: false,
            site: base.name.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com",
          });
        }
        destination = "accounts/" + id;
        message = base.name + (edit ? " saved" : " added");
        d.log.unshift({
          id: "l" + ++d.seq,
          kind: "contact",
          title: (edit ? "Updated company: " : "New account: ") + base.name,
          body: base.industry + " · " + base.city,
          contact: "",
          deal: "",
          t: now,
          who: d.me,
        });
      }
    });
    close();
    toast(
      message,
      entity === "deal" && !edit
        ? () =>
            update((d) => {
              d.deals = d.deals.filter((x) => x.id !== id);
            })
        : undefined,
    );
    if (destination) go(destination);
  }
  return (
    <Dialog
      title={(edit ? "Edit " : "New ") + view}
      wide={entity !== "account"}
      description={
        edit
          ? undefined
          : entity === "deal"
            ? "It starts in the pipeline and on the company’s page."
            : entity === "contact"
              ? "They start as a lead you own."
              : undefined
      }
    >
      <form ref={ref} noValidate className="s-form" onSubmit={submit}>
        {entity === "deal" && (
          <>
            {input(
              "name",
              "Deal name",
              "Rooftop array · Plant 2",
              "text",
              "What you are selling, and where.",
            )}
            <div className="s-form-grid">
              {companyField}
              {select(
                "contact",
                "Contact",
                data.contacts
                  .filter((c) => c.account === v.account)
                  .map((c) => ({ value: c.id, label: fullName(c) })),
              )}
              {select(
                "product",
                "Product",
                Object.entries(products).map(([id, p]) => ({ value: id, label: p.name })),
              )}
              <Field label="Value" error={errors.value}>
                <span className="s-money-input">
                  <i>$</i>
                  <input
                    name="value"
                    value={v.value}
                    placeholder="48,000"
                    inputMode="decimal"
                    aria-invalid={!!errors.value}
                    onChange={(e) => set("value", e.target.value)}
                  />
                </span>
              </Field>
              {select(
                "stage",
                "Stage",
                openStates.map((s) => ({ value: s.id, label: s.name })),
              )}
              {input("close", "Expected close", "", "date")}
            </div>
          </>
        )}
        {entity === "contact" && (
          <div className="s-form-grid">
            {input("first", "First name", "Ines")}
            {input("last", "Last name", "Varga")}
            {input("email", "Email", "ines@company.com", "email")}
            {input("phone", "Phone", "+1 415 555 0100", "tel")}
            {input("title", "Job title", "Facilities Manager")}
            {companyField}
            {select(
              "source",
              "Where they came from",
              Object.entries(sources).map(([value, s]) => ({ value, label: s.name })),
            )}
          </div>
        )}
        {entity === "account" && (
          <>
            {input("name", "Company name", "Northgate Storage")}
            <div className="s-form-grid">
              {select(
                "industry",
                "Industry",
                industries.map((i) => ({ value: i, label: i })),
              )}
              {input("sites", "Sites", "1")}
            </div>
            {input("city", "City", "Sacramento")}
          </>
        )}
        <div className="s-form-actions">
          <button className="btn" type="button" onClick={close}>
            Cancel
          </button>
          <button className="btn btn--primary" type="submit">
            <Icon
              name={entity === "contact" ? "userPlus" : entity === "account" ? "building" : "plus"}
              size={16}
            />
            {edit ? "Save changes" : "Add " + view}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
