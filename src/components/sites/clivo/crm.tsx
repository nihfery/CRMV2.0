"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import initialData from "./data/seed.json";
import { applyAppearance, defaultAppearance, type Appearance } from "./appearance";
import { localHref, readRoute, sections } from "./routes";

type Fixture = typeof initialData;
type Activity = Omit<Fixture["log"][number], "contact" | "deal" | "body"> & {
  contact?: string;
  deal?: string;
  body?: string;
};
type Task = Omit<Fixture["tasks"][number], "contact" | "deal" | "where"> & {
  contact?: string;
  deal?: string;
  where?: string;
};
export type CRMData = Omit<Fixture, "log" | "tasks"> & { log: Activity[]; tasks: Task[] };
export type DialogState = { kind: string; id?: string; params?: Record<string, string> };
type ToastItem = { id: number; message: string; undo?: () => void };
export const demoDate = new Date(2026, 11, 3, 10, 20).getTime();
const sessionStart = Date.now();
export const demoNow = () =>
  typeof window === "undefined" ? demoDate : demoDate + (Date.now() - sessionStart);

// The fixture was captured in UTC+7. The original demo anchors its calendar to
// local wall time, including users in time zones with daylight saving changes.
function freshData(): CRMData {
  if (new Date(demoDate).getTimezoneOffset() === -420) return initialData;
  return JSON.parse(JSON.stringify(initialData), (_key: string, value: unknown) => {
    if (typeof value !== "number" || value < 1.5e12 || value > 2e12) return value;
    const d = new Date(value + 7 * 3600000);
    return new Date(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate(),
      d.getUTCHours(),
      d.getUTCMinutes(),
      d.getUTCSeconds(),
      d.getUTCMilliseconds(),
    ).getTime();
  }) as CRMData;
}

function browserStore<T extends object>(key: string, defaults: T) {
  let current = defaults;
  let last: string | null | undefined;
  const listeners = new Set<() => void>();
  function read() {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== last) {
        last = raw;
        current = raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
      }
    } catch {
      /* Private browsing can restrict persistence. */
    }
    return current;
  }
  function notify() {
    listeners.forEach((listener) => listener());
  }
  function changed(event: StorageEvent) {
    if (event.key === key || event.key === null) notify();
  }
  return {
    read,
    server: () => defaults,
    subscribe(listener: () => void) {
      if (!listeners.size) window.addEventListener("storage", changed);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener("storage", changed);
      };
    },
    write(next: T) {
      current = next;
      try {
        const raw = JSON.stringify(next);
        window.localStorage.setItem(key, raw);
        last = raw;
      } catch {
        /* Keep the session usable in memory. */
      }
      notify();
    },
  };
}

const records = browserStore("clivo:data", freshData());
const preferences = browserStore("clivo:appearance", defaultAppearance);
const navEvent = "clivo:navigate";
function subscribeUrl(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener(navEvent, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(navEvent, listener);
  };
}
const browserUrl = () => location.pathname + location.search;

type CRMContextValue = ReturnType<typeof readRoute> & {
  data: CRMData;
  update(recipe: (draft: CRMData) => void): void;
  resetData(): void;
  setSignedIn(value: boolean, remember?: boolean): void;
  appearance: Appearance;
  setAppearance(patch: Partial<Appearance>): void;
  go(path: string): void;
  replaceQuery(patch: Record<string, string | null>): void;
  dialog: DialogState | null;
  open(kind: string, id?: string, params?: Record<string, string>): void;
  close(): void;
  toast(message: string, undo?: () => void): void;
  toasts: ToastItem[];
  dismissToast(id: number): void;
};
const CRMContext = createContext<CRMContextValue | null>(null);

export function CRMProvider({ initialUrl, children }: { initialUrl: string; children: ReactNode }) {
  const url = useSyncExternalStore(subscribeUrl, browserUrl, () => initialUrl);
  const route = useMemo(() => readRoute(url), [url]);
  const savedData = useSyncExternalStore(records.subscribe, records.read, records.server);
  const tabSession = useSyncExternalStore(
    subscribeUrl,
    () => sessionStorage.getItem("clivo:tab-session") === "active",
    () => false,
  );
  const data = useMemo(
    () => (tabSession && !savedData.signedIn ? { ...savedData, signedIn: true } : savedData),
    [savedData, tabSession],
  );
  const appearance = useSyncExternalStore(
    preferences.subscribe,
    preferences.read,
    preferences.server,
  );
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIndex = useRef(0);
  const pageTransition = useRef<ViewTransition | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const close = useCallback(() => setDialog(null), []);
  const open = useCallback(
    (kind: string, id?: string, params?: Record<string, string>) => setDialog({ kind, id, params }),
    [],
  );
  const go = useCallback((path: string) => {
    const next = localHref(path);
    setDialog(null);
    if (browserUrl() === next) {
      window.dispatchEvent(new Event(navEvent));
      return;
    }
    const from = readRoute(browserUrl()),
      to = readRoute(next);
    const navigate = () => {
      window.history.pushState(null, "", next);
      window.dispatchEvent(new Event(navEvent));
    };
    const root = document.documentElement;
    if (
      from.page === to.page ||
      !document.startViewTransition ||
      root.dataset.motion === "calm" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      navigate();
      return;
    }
    pageTransition.current?.skipTransition();
    root.dataset.navMotion =
      sections.findIndex((s) => s[0] === to.page) >= sections.findIndex((s) => s[0] === from.page)
        ? "forward"
        : "back";
    const transition = document.startViewTransition(() => flushSync(navigate));
    pageTransition.current = transition;
    void transition.finished
      .finally(() => {
        if (pageTransition.current === transition) {
          delete root.dataset.navMotion;
          pageTransition.current = null;
        }
      })
      .catch(() => {});
  }, []);
  const replaceQuery = useCallback((patch: Record<string, string | null>) => {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    window.history.replaceState(null, "", url.pathname + url.search);
    window.dispatchEvent(new Event(navEvent));
  }, []);
  const update = useCallback((recipe: (draft: CRMData) => void) => {
    const draft = structuredClone(records.read());
    recipe(draft);
    records.write(draft);
  }, []);
  const resetData = useCallback(() => records.write(structuredClone(records.server())), []);
  const setSignedIn = useCallback(
    (value: boolean, remember = true) => {
      if (value && !remember) sessionStorage.setItem("clivo:tab-session", "active");
      else sessionStorage.removeItem("clivo:tab-session");
      update((d) => {
        d.signedIn = value && remember;
      });
      window.dispatchEvent(new Event(navEvent));
    },
    [update],
  );
  const setAppearance = useCallback((patch: Partial<Appearance>) => {
    const next = { ...preferences.read(), ...patch };
    preferences.write(next);
    applyAppearance(next);
  }, []);
  const dismissToast = useCallback(
    (id: number) => setToasts((items) => items.filter((item) => item.id !== id)),
    [],
  );
  const toast = useCallback(
    (message: string, undo?: () => void) => {
      const id = ++toastIndex.current;
      setToasts((items) => [...items.slice(-2), { id, message, undo }]);
      const timer = setTimeout(
        () => {
          dismissToast(id);
          timers.current.delete(timer);
        },
        undo ? 7000 : 4200,
      );
      timers.current.add(timer);
    },
    [dismissToast],
  );
  useEffect(() => {
    if (appearance !== preferences.read()) return;
    applyAppearance(appearance);
    document.documentElement.dataset.clivoReady = "true";
    const media = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyAppearance(appearance);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [appearance]);
  useEffect(() => {
    const activeTimers = timers.current;
    window.addEventListener("popstate", close);
    return () => {
      window.removeEventListener("popstate", close);
      activeTimers.forEach(clearTimeout);
    };
  }, [close]);
  return (
    <CRMContext.Provider
      value={{
        ...route,
        data,
        update,
        resetData,
        setSignedIn,
        appearance,
        setAppearance,
        go,
        replaceQuery,
        dialog,
        open,
        close,
        toast,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  const value = useContext(CRMContext);
  if (!value) throw new Error("A CRM workspace is required.");
  return value;
}
