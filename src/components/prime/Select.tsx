import { memo, useRef } from "react";
import { Dropdown, type DropdownChangeEvent } from "primereact/dropdown";
import { MultiSelect, type MultiSelectChangeEvent } from "primereact/multiselect";

export interface Option<T extends string | number = string> {
  value: T;
  label: string;
}

const Caret = () => <span className="sel-caret" aria-hidden="true" />;

/** Pins the menu to the width of the control it belongs to. */
const matchWidth = (control: HTMLElement | null, menu: HTMLElement | null | undefined) => {
  if (control && menu) menu.style.width = `${control.getBoundingClientRect().width}px`;
};

interface SelectProps<T extends string | number> {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  filter?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}

/** Single select (replaces Choices.js `select.fld`). */
function SelectBase<T extends string | number>({
  options, value, onChange, placeholder = "Select", className = "", ariaLabel, filter, disabled, invalid,
}: SelectProps<T>) {
  const ref = useRef<Dropdown>(null);
  return (
    <Dropdown
      ref={ref}
      unstyled
      value={value}
      options={options}
      optionLabel="label"
      optionValue="value"
      placeholder={placeholder}
      filter={filter}
      disabled={disabled}
      onChange={(e: DropdownChangeEvent) => onChange((e.value as T | null) ?? null)}
      onShow={() => matchWidth(ref.current?.getElement() ?? null, ref.current?.getOverlay())}
      dropdownIcon={<Caret />}
      collapseIcon={<Caret />}
      appendTo={document.body}
      panelClassName="sel-panel"
      scrollHeight="300px"
      filterPlaceholder="Search…"
      emptyMessage="No options"
      aria-label={ariaLabel}
      className={`sel ${invalid ? "is-invalid" : ""} ${className}`.trim()}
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
        filterContainer: { className: "sel-filter" },
        filterIcon: { className: "hidden" },
        filterInput: { className: "" },
        emptyMessage: { className: "sel-empty" },
      }}
    />
  );
}
export const Select = memo(SelectBase) as typeof SelectBase;

interface TagSelectProps<T extends string | number> {
  options: Option<T>[];
  value: T[];
  onChange: (value: T[]) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

/** Multi-select shown as removable chips (replaces Choices.js multiple). */
function TagSelectBase<T extends string | number>({ options, value, onChange, placeholder = "Select", className = "", ariaLabel }: TagSelectProps<T>) {
  const ref = useRef<MultiSelect>(null);
  return (
    <MultiSelect
      ref={ref}
      unstyled
      value={value}
      options={options}
      optionLabel="label"
      optionValue="value"
      placeholder={placeholder}
      display="chip"
      showSelectAll={false}
      onChange={(e: MultiSelectChangeEvent) => onChange((e.value as T[] | null) ?? [])}
      onShow={() => matchWidth(ref.current?.getElement() ?? null, ref.current?.getOverlay())}
      dropdownIcon={<Caret />}
      appendTo={document.body}
      panelClassName="sel-panel"
      aria-label={ariaLabel}
      className={`sel sel-multi ${className}`.trim()}
      pt={{
        root: (o) => ({ "data-open": o?.state.overlayVisible ? "true" : "false" }),
        labelContainer: { className: "sel-value sel-chips" },
        label: { className: "sel-chips" },
        token: { className: "sel-chip" },
        tokenLabel: { className: "sel-chip-label" },
        removeTokenIcon: { className: "sel-chip-remove" },
        trigger: { className: "sel-trigger" },
        panel: { className: "sel-panel" },
        header: { className: "hidden" },
        checkboxContainer: { className: "hidden" },
        wrapper: { className: "sel-list" },
        list: { className: "sel-options" },
        item: (o) => ({ className: "sel-option", "data-selected": o?.context.selected ? "true" : "false" }),
        emptyMessage: { className: "sel-empty" },
      }}
    />
  );
}
export const TagSelect = memo(TagSelectBase) as typeof TagSelectBase;
