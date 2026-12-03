import { beforeEach, describe, expect, it, vi } from "vitest";

// "Back" goes where the person came from: past forms and sign-in, through push, replace and the browser's own back.
const nativePush = window.history.pushState;
const nativeReplace = window.history.replaceState;

// Each test starts from the browser's own history methods, an empty mirror and one unstamped page.
async function freshHistory(start: string) {
  window.history.pushState = nativePush;
  window.history.replaceState = nativeReplace;
  window.history.replaceState(null, "", start);
  sessionStorage.clear();
  vi.resetModules();
  const navHistory = await import("@/lib/nav-history");
  navHistory.installNavHistory();
  return navHistory;
}

function waitForPop(): Promise<void> {
  return new Promise((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
}

describe("back", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns to the filtered list a detail page was opened from", async () => {
    const { backSteps } = await freshHistory("/ar/orders");
    window.history.replaceState(null, "", "/ar/orders?discount=ANY");
    window.history.pushState(null, "", "/ar/orders/1");
    expect(backSteps()).toBe(1);
  });

  it("has nowhere to go on a page opened directly", async () => {
    const { backSteps } = await freshHistory("/ar/orders/1");
    expect(backSteps()).toBeNull();
  });

  it("never returns to a saved form: the form was replaced by the record", async () => {
    const { backSteps } = await freshHistory("/ar/orders/1");
    window.history.pushState(null, "", "/ar/orders/1/exchange");
    window.history.replaceState(null, "", "/ar/orders/2");
    expect(backSteps()).toBe(1);
  });

  it("steps over a form left unsaved", async () => {
    const { backSteps } = await freshHistory("/ar/products");
    window.history.pushState(null, "", "/ar/products/new");
    window.history.pushState(null, "", "/ar/products/9");
    expect(backSteps()).toBe(2);
  });

  it("never returns to the sign-in page", async () => {
    const { backSteps } = await freshHistory("/ar/login");
    window.history.replaceState(null, "", "/ar/dashboard");
    window.history.pushState(null, "", "/ar/login");
    window.history.pushState(null, "", "/ar/orders/1");
    expect(backSteps()).toBe(2);
  });

  it("follows the browser's own back button", async () => {
    const { backSteps } = await freshHistory("/ar/customers");
    window.history.pushState(null, "", "/ar/customers/5");
    window.history.pushState(null, "", "/ar/orders/7");
    const popped = waitForPop();
    window.history.back();
    await popped;
    expect(window.location.pathname).toBe("/ar/customers/5");
    expect(backSteps()).toBe(1);
  });

  it("forgets the pages ahead once a new page is opened after going back", async () => {
    const { backSteps } = await freshHistory("/ar/suppliers");
    window.history.pushState(null, "", "/ar/suppliers/1");
    const popped = waitForPop();
    window.history.back();
    await popped;
    window.history.pushState(null, "", "/ar/suppliers/2");
    expect(backSteps()).toBe(1);
  });
});
