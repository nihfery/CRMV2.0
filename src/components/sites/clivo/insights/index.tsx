"use client";

import { useEffect } from "react";
import { useCRM } from "../crm";
import { Overview } from "./overview";
import { ProjectDialog, Projects } from "./projects";
import { InvoiceDialog, Revenue } from "./revenue";
import "./insights.css";
import "./projects.css";
import "./revenue.css";
import "./responsive.css";

export function InsightsPage() {
  const { page, sub, appearance } = useCRM();
  useEffect(() => {
    if (
      appearance.motion === "calm" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const targets = document.querySelectorAll<HTMLElement>(
      ".in-signals > a,.in-row > section,.in-revenue-charts > section,.in-kpis > section,.in-invoice-totals > button,.in-projects-grid > article,.in-quota-cards > section",
    );
    const animated: Animation[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        visible.forEach(({ target }, i) => {
          observer.unobserve(target);
          const element = target as HTMLElement;
          element.style.removeProperty("opacity");
          const anim = element.animate(
            [
              { opacity: 0, transform: "translateY(16px) scale(.985)" },
              { opacity: 1, transform: "translateY(0) scale(1)" },
            ],
            {
              duration: 680,
              delay: Math.min(i, 5) * 45,
              easing: "cubic-bezier(.22,1,.36,1)",
              fill: "backwards",
            },
          );
          animated.push(anim);
        });
      },
      { threshold: 0.01 },
    );
    for (const element of targets) {
      element.style.opacity = "0";
      observer.observe(element);
    }
    return () => {
      observer.disconnect();
      animated.forEach((animation) => animation.cancel());
      targets.forEach((element) => element.style.removeProperty("opacity"));
    };
  }, [page, sub, appearance.motion]);
  if (page === "projects") return <Projects />;
  if (page === "revenue") return <Revenue />;
  return <Overview />;
}

export function InsightsDialog() {
  const { dialog } = useCRM();
  if (!dialog?.id) return null;
  if (dialog.kind === "project") return <ProjectDialog id={dialog.id} />;
  if (dialog.kind === "invoice") return <InvoiceDialog id={dialog.id} />;
  return null;
}
