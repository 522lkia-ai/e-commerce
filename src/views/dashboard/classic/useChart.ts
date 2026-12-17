import { useEffect, useRef, type RefObject } from "react";
import type { Chart, ChartConfiguration, ChartType } from "chart.js";

export const COLORS = { indigo: "#6366F1", violet: "#8B5CF6", cyan: "#22D3EE", emerald: "#10B981", amber: "#F59E0B", rose: "#F43F5E", slate: "#94A3B8" };

/** Chart text and grid colours follow the theme tokens. */
export function themeColors() {
  const cs = getComputedStyle(document.documentElement);
  return {
    text: cs.getPropertyValue("--muted").trim() || "#64748b",
    grid: cs.getPropertyValue("--line").trim() || "#e2e8f0",
  };
}

export function gradient(chart: Chart, top: string, bottom: string): string | CanvasGradient {
  const area = chart.chartArea;
  if (!area) return top;
  const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
}

export function tooltipStyle() {
  return {
    backgroundColor: "rgba(11, 18, 32, 0.94)",
    titleColor: "#fff",
    bodyColor: "#cbd5e1",
    padding: 12,
    cornerRadius: 12,
    boxPadding: 6,
    usePointStyle: true,
    displayColors: true,
  };
}

export function axisBase() {
  const c = themeColors();
  return { grid: { color: c.grid, drawTicks: false }, border: { display: false }, ticks: { color: c.text, padding: 8 } };
}

function applyChartTheme(chart: Chart) {
  const c = themeColors();
  const scales = chart.options.scales ?? {};
  Object.values(scales).forEach((s) => {
    if (!s) return;
    if (s.grid && s.grid.display !== false) s.grid.color = c.grid;
    if (s.ticks) s.ticks.color = c.text;
  });
  chart.update("none");
}

/**
 * Creates a Chart.js chart on the returned canvas ref (Chart.js loads on demand, as in the source), re-themes it when
 * `data-theme` changes and destroys it on unmount. `build` runs once; later data changes go through `chartRef.current`.
 */
export function useChart<T extends ChartType>(build: () => ChartConfiguration<T>): { canvasRef: RefObject<HTMLCanvasElement | null>; chartRef: RefObject<Chart | null> } {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);
  const buildRef = useRef(build);
  useEffect(() => {
    let disposed = false;
    let observer: MutationObserver | null = null;
    void import("chart.js/auto").then((mod) => {
      const canvas = canvasRef.current;
      if (disposed || !canvas) return;
      const ChartJS = mod.default;
      ChartJS.defaults.font.family = '"Google Sans Flex", sans-serif';
      ChartJS.defaults.font.size = 12;
      ChartJS.defaults.animation = { ...(ChartJS.defaults.animation || {}), duration: 900 };
      const chart = new ChartJS(canvas, buildRef.current() as unknown as ChartConfiguration);
      chartRef.current = chart;
      observer = new MutationObserver(() => applyChartTheme(chart));
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, []);
  return { canvasRef, chartRef };
}
