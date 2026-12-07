"use client";

import { useCRM } from "../crm";
import { Accounts } from "./accounts";
import { Contacts } from "./contacts";
import { CompanyDrawer, ContactDrawer, DealDrawer } from "./drawers";
import { SalesForm } from "./forms";
import { Pipeline } from "./pipeline";
import { Starred } from "./starred";
import "./sales.css";
import "./profile.css";
import "./dialogs.css";

export function SalesPage() {
  const { page } = useCRM();
  switch (page) {
    case "accounts":
      return <Accounts />;
    case "contacts":
      return <Contacts />;
    case "pipeline":
      return <Pipeline />;
    case "starred":
      return <Starred />;
    default:
      return null;
  }
}

export function SalesDialog() {
  const { data, dialog } = useCRM();
  if (!dialog) return null;
  if (
    [
      "new-deal",
      "edit-deal",
      "new-contact",
      "edit-contact",
      "new-account",
      "edit-account",
    ].includes(dialog.kind)
  )
    return <SalesForm key={dialog.kind + (dialog.id ?? "")} />;
  if (dialog.kind === "deal") {
    const record = data.deals.find((d) => d.id === dialog.id);
    return record ? <DealDrawer key={record.id} deal={record} /> : null;
  }
  if (dialog.kind === "contact") {
    const record = data.contacts.find((d) => d.id === dialog.id);
    return record ? <ContactDrawer key={record.id} person={record} /> : null;
  }
  if (dialog.kind === "account") {
    const record = data.accounts.find((d) => d.id === dialog.id);
    return record ? <CompanyDrawer key={record.id} company={record} /> : null;
  }
  return null;
}
