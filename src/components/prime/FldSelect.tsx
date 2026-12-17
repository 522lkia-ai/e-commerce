import { Children, forwardRef, isValidElement, useImperativeHandle, useRef, type ChangeEvent, type ReactElement, type ReactNode } from "react";
import { Dropdown, type DropdownChangeEvent } from "primereact/dropdown";

interface Opt { value: string; label: string; disabled?: boolean }

/** Reads `<option>` children (also inside fragments / arrays) into a flat option list. */
function readOptions(children: ReactNode, out: Opt[] = []): Opt[] {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const el = child as ReactElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }>;
    if (el.type === "option") {
      const label = Children.toArray(el.props.children).join("");
      out.push({ value: String(el.props.value ?? label), label, disabled: el.props.disabled });
    } else if (el.props.children) readOptions(el.props.children, out);
  });
  return out;
}

interface OptGroup { label: string; items: Opt[] }

/** `<optgroup>` children become labelled groups (the template's Choices.js shows them as group headings). */
function readGroups(children: ReactNode): OptGroup[] | null {
  const groups: OptGroup[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const el = child as ReactElement<{ label?: string; children?: ReactNode }>;
    if (el.type === "optgroup") groups.push({ label: String(el.props.label ?? ""), items: readOptions(el.props.children) });
    else if (el.type !== "option" && el.props.children) groups.push(...(readGroups(el.props.children) ?? []));
  });
  return groups.length ? groups : null;
}

const Caret = () => <span className="sel-caret" aria-hidden="true" />;
const MAX_PLAIN = 8; // the template shows a search box once a list has more than 8 options

export interface FldSelectProps {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  children?: ReactNode;
  className?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  title?: string;
}

export interface FldSelectHandle { focus: () => void }

/**
 * Drop-in replacement for `<select className="fld">`, the way the template turns every `select.fld` into a styled
 * Choices.js dropdown. Same API as a native select (value / onChange(e.target.value) / <option> children), rendered with
 * PrimeReact Dropdown and the `.sel-*` skin (which mirrors the template's `.choices.fx` look). `fld-sm` gives the small size.
 */
const FldSelect = forwardRef<FldSelectHandle, FldSelectProps>(function FldSelect(
  { value, defaultValue, onChange, children, className = "", id, name, disabled, title, ...aria },
  ref,
) {
  const dd = useRef<Dropdown>(null);
  useImperativeHandle(ref, () => ({ focus: () => dd.current?.focus() }), []);
  const options = readOptions(children);
  const groups = readGroups(children);
  const small = /\bfld-sm\b/.test(className);
  const invalid = /\bis-invalid\b/.test(className) || aria["aria-invalid"] === true || aria["aria-invalid"] === "true";
  // keep layout utilities (widths, margins) from the original className; the field look itself comes from .sel
  const extra = className.split(/\s+/).filter((c) => c && c !== "fld" && c !== "fld-sm" && c !== "is-invalid").join(" ");
  const current = value ?? defaultValue;

  return (
    <Dropdown
      ref={dd}
      unstyled
      inputId={id}
      name={name}
      value={current === undefined ? undefined : String(current)}
      options={groups ?? options}
      optionLabel="label"
      optionValue="value"
      optionDisabled="disabled"
      optionGroupLabel={groups ? "label" : undefined}
      optionGroupChildren={groups ? "items" : undefined}
      disabled={disabled}
      filter={options.length > MAX_PLAIN}
      onChange={(e: DropdownChangeEvent) => {
        const v = String(e.value ?? "");
        const target = { value: v, name: name ?? "" } as HTMLSelectElement;
        onChange?.({ target, currentTarget: target } as ChangeEvent<HTMLSelectElement>);
      }}
      onShow={() => {
        const el = dd.current?.getElement();
        const menu = dd.current?.getOverlay();
        if (el && menu) menu.style.minWidth = `${el.getBoundingClientRect().width}px`;
      }}
      dropdownIcon={<Caret />}
      collapseIcon={<Caret />}
      appendTo={document.body}
      panelClassName={`sel-panel ${small ? "sel-panel-sm" : ""}`}
      scrollHeight="16.5rem"
      filterPlaceholder="Search…"
      emptyMessage="No options"
      emptyFilterMessage="No results found"
      aria-label={aria["aria-label"]}
      tooltip={title}
      className={`sel ${small ? "sel-sm" : ""} ${invalid ? "is-invalid" : ""} ${extra}`.replace(/\s+/g, " ").trim()}
      pt={{
        root: (o) => ({ "data-open": o?.state.overlayVisible ? "true" : "false" }),
        input: { className: "sel-value" },
        trigger: { className: "sel-trigger" },
        panel: { className: "sel-panel" },
        wrapper: { className: "sel-list" },
        list: { className: "sel-options" },
        item: (o) => ({
          className: "sel-option",
          "data-selected": o?.context.selected ? "true" : "false",
          "data-focused": o?.context.focused ? "true" : "false",
        }),
        itemGroup: { className: "sel-group" },
        filterContainer: { className: "sel-filter" },
        filterIcon: { className: "hidden" },
        emptyMessage: { className: "sel-empty" },
      }}
    />
  );
});

export default FldSelect;
