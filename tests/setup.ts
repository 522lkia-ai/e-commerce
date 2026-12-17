import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// The browser APIs jsdom does not ship, used by PrimeReact and by the app's own components.
const win = window as unknown as {
  matchMedia?: (q: string) => MediaQueryList;
  ResizeObserver?: new (cb: ResizeObserverCallback) => { observe(): void; unobserve(): void; disconnect(): void };
  IntersectionObserver?: new (cb: IntersectionObserverCallback) => { observe(): void; unobserve(): void; disconnect(): void };
};

if (!win.matchMedia) {
  win.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

if (!win.ResizeObserver) {
  win.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof win.ResizeObserver;
}

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

const urlApi = URL as unknown as { createObjectURL?: (b: Blob) => string; revokeObjectURL?: (u: string) => void };
urlApi.createObjectURL ||= () => "blob:dreams-pos-test";
urlApi.revokeObjectURL ||= () => {};

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});
