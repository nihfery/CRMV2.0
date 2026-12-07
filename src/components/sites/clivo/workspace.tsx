"use client";

import { useEffect, useLayoutEffect, useRef, type MouseEvent } from "react";
import { CRMProvider, useCRM } from "./crm";
import { Navigation } from "./navigation";
import { ShellDialogs } from "./shell-dialogs";
import { DemoSession } from "./session";
import { Icon } from "./ui";
import "./theme.css";
import "./controls.css";
import "./shell.css";
import "./overlays.css";
import { AdminPage } from "./admin";
import { SalesPage, SalesDialog } from "./sales";
import { InsightsPage, InsightsDialog } from "./insights";
import { WorkPage, WorkDialog } from "./work";

function WorkspaceBody() {
  const { page, sub, title, data, go, toasts, dismissToast, appearance } = useCRM();
  const scroll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const region = scroll.current;
    if (
      !region ||
      appearance.motion === "calm" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const cards = [
      ...region.querySelectorAll<HTMLElement>(".workspace-view .card,.workspace-view .in-signal"),
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        let index = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const card = entry.target as HTMLElement;
          card.style.setProperty("--enter-delay", Math.min(index++, 7) * 35 + "ms");
          card.dataset.clivoEnter = "visible";
          observer.unobserve(card);
        }
      },
      {
        root: matchMedia("(max-width:760px)").matches ? null : region,
        rootMargin: "0px 0px 12px",
        threshold: 0.015,
      },
    );
    cards.forEach((card) => {
      card.dataset.clivoEnter = "waiting";
      observer.observe(card);
    });
    return () => {
      observer.disconnect();
      cards.forEach((card) => {
        delete card.dataset.clivoEnter;
        card.style.removeProperty("--enter-delay");
      });
    };
  }, [page, sub, appearance.motion, data.signedIn]);
  useEffect(() => {
    document.title = title;
    scroll.current?.scrollTo({ top: 0, behavior: "instant" });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [page, sub, title]);
  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link =
      event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link || link.target || link.download || link.getAttribute("href")?.startsWith("#")) return;
    const url = new URL(link.href);
    if (url.origin === location.origin && /^\/clivo(?:\/|$)/.test(url.pathname)) {
      event.preventDefault();
      go(url.pathname + url.search);
    }
  }
  return (
    <div className="clivo" onClick={navigate}>
      <a className="skip-clivo" href="#main">
        Skip to content
      </a>
      {data.signedIn ? (
        <>
          <Navigation />
          <div className="workspace-scroll" ref={scroll}>
            <main id="main" tabIndex={-1} className="workspace-content">
              <div key={page} className="workspace-view">
                {["overview", "projects", "revenue"].includes(page) ? (
                  <InsightsPage />
                ) : ["contacts", "accounts", "pipeline", "starred"].includes(page) ? (
                  <SalesPage />
                ) : ["data", "settings", "help"].includes(page) ? (
                  <AdminPage />
                ) : (
                  <WorkPage />
                )}
              </div>
            </main>
          </div>
          <ShellDialogs />
          <SalesDialog />
          <InsightsDialog />
          <WorkDialog />
        </>
      ) : (
        <DemoSession />
      )}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="clivo-toast">
            <span>{t.message}</span>
            {t.undo && (
              <button
                onClick={() => {
                  t.undo?.();
                  dismissToast(t.id);
                }}
              >
                Undo
              </button>
            )}
            <button aria-label="Dismiss notification" onClick={() => dismissToast(t.id)}>
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Workspace({ initialUrl }: { initialUrl: string }) {
  return (
    <CRMProvider initialUrl={initialUrl}>
      <WorkspaceBody />
    </CRMProvider>
  );
}
