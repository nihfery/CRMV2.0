"use client";

import { useCRM } from "../crm";
import { ActivityPage } from "./activity";
import { CalendarPage, ScheduleDialog, TaskDialog } from "./calendar";
import { CallDialog, CallsPage } from "./calls";
import { CampaignDelivery, CampaignDialog, CampaignsPage, NewCampaignDialog } from "./campaigns";
import { ComposeDialog, InboxPage } from "./inbox";
import "./work.css";
import "./work-records.css";

export function WorkPage() {
  const { page } = useCRM();
  switch (page) {
    case "inbox":
      return <InboxPage />;
    case "calendar":
      return <CalendarPage />;
    case "calls":
      return <CallsPage />;
    case "campaigns":
      return <CampaignsPage />;
    case "activity":
      return <ActivityPage />;
    default:
      return null;
  }
}
function ActiveDialog() {
  const { dialog } = useCRM();
  switch (dialog?.kind) {
    case "compose":
      return <ComposeDialog />;
    case "task":
      return <TaskDialog />;
    case "edit-task":
    case "new-task":
      return <ScheduleDialog />;
    case "new-call":
      return <CallDialog />;
    case "campaign":
    case "delete-campaign":
      return <CampaignDialog />;
    case "new-campaign":
      return <NewCampaignDialog />;
    default:
      return null;
  }
}
export function WorkDialog() {
  const { dialog } = useCRM();
  return (
    <>
      <CampaignDelivery />
      <ActiveDialog key={JSON.stringify(dialog)} />
    </>
  );
}
