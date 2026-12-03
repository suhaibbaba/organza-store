import { BACK_SKIP_SEGMENTS } from "@/constants/breadcrumb";
import { NAV_HISTORY_INDEX_STATE, NAV_HISTORY_KEY } from "@/constants/storage";
import type { NavHistory } from "@/types/layout";

// A per-tab mirror of the browser's history: each entry this app writes carries its position, so "back" knows
// exactly how many steps lead to the page the person came from — push, replace, reload and the browser's own
// back button included.

let installed = false;

function load(): NavHistory {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(NAV_HISTORY_KEY) ?? "null") as NavHistory | null;
    if (parsed && Array.isArray(parsed.urls) && typeof parsed.index === "number") {
      return parsed;
    }
  } catch {
    // Unreadable: start again from this page.
  }
  return { urls: [], index: -1 };
}

function save(history: NavHistory) {
  try {
    sessionStorage.setItem(NAV_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Private mode: back falls back to the parent page.
  }
}

function toEntry(url: string | URL | null | undefined): string {
  const resolved = new URL(url ?? window.location.href, window.location.href);
  return `${resolved.pathname}${resolved.search}`;
}

function indexOf(state: unknown): number | null {
  const value = (state as Record<string, unknown> | null)?.[NAV_HISTORY_INDEX_STATE];
  return typeof value === "number" ? value : null;
}

function withIndex(state: unknown, index: number): Record<string, unknown> {
  return { ...((state as Record<string, unknown> | null) ?? {}), [NAV_HISTORY_INDEX_STATE]: index };
}

// Wraps pushState/replaceState once, stamping every entry with its position; popstate reads the stamp back.
export function installNavHistory(): void {
  if (installed || typeof window === "undefined") {
    return;
  }
  installed = true;
  const push = window.history.pushState.bind(window.history);
  const replace = window.history.replaceState.bind(window.history);

  const current = load();
  const here = indexOf(window.history.state) ?? (current.index < 0 ? 0 : current.index + 1);
  const urls = current.urls.slice(0, here);
  urls[here] = toEntry(window.location.href);
  save({ urls, index: here });
  replace(withIndex(window.history.state, here), "");

  window.history.pushState = (state: unknown, unused: string, url?: string | URL | null) => {
    const history = load();
    // A push after going back drops the entries ahead, as the browser does.
    const urls = [...history.urls.slice(0, history.index + 1), toEntry(url)];
    const index = urls.length - 1;
    save({ urls, index });
    push(withIndex(state, index), unused, url);
  };
  window.history.replaceState = (state: unknown, unused: string, url?: string | URL | null) => {
    const history = load();
    const index = Math.max(history.index, 0);
    const urls = [...history.urls];
    urls[index] = toEntry(url);
    save({ urls, index });
    replace(withIndex(state, index), unused, url);
  };
  window.addEventListener("popstate", (event) => {
    const index = indexOf(event.state);
    const history = load();
    if (index !== null) {
      history.urls[index] = toEntry(window.location.href);
      save({ urls: history.urls, index });
    }
  });
}

function pathOf(url: string): string {
  return url.split("?")[0] ?? url;
}

function isBackTarget(url: string | undefined, current: string): boolean {
  if (!url) {
    return false;
  }
  const path = pathOf(url);
  const last = path.split("/").filter(Boolean).pop() ?? "";
  return path !== pathOf(current) && !BACK_SKIP_SEGMENTS.includes(last);
}

// Steps back to the nearest page worth returning to (never a form, never this same page); null when there is none.
export function backSteps(): number | null {
  const { urls, index } = load();
  const current = urls[index];
  if (current === undefined) {
    return null;
  }
  for (let step = index - 1; step >= 0; step -= 1) {
    if (isBackTarget(urls[step], current)) {
      return index - step;
    }
  }
  return null;
}
