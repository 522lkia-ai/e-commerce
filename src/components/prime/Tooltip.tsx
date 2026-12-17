import { Tooltip as PrimeTooltip } from "primereact/tooltip";

/**
 * Mount once. Any element with `data-pr-tooltip="text"` (and optional `data-pr-position`) shows the tip;
 * add `className="has-tip"` to the elements, or pass a different `target` selector.
 */
export default function TooltipHost({ target = "[data-pr-tooltip]" }: { target?: string }) {
  return <PrimeTooltip target={target} unstyled pt={{ root: { className: "tip" }, text: { className: "tip-text" }, arrow: { className: "tip-arrow" } }} />;
}
