import { Calendar, type CalendarPassThroughOptions } from "primereact/calendar";
import "./datetime.css";

const cn = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

const pt: CalendarPassThroughOptions = {
  root: { className: "dp" },
  input: { root: { className: "fld dp-input" } },
  dropdownButton: { root: { className: "dp-icon" } },
  panel: { className: "dp-panel" },
  header: { className: "dp-header" },
  previousButton: { className: "dp-nav" },
  nextButton: { className: "dp-nav" },
  title: { className: "dp-title" },
  monthTitle: { className: "dp-title-btn" },
  yearTitle: { className: "dp-title-btn" },
  decadeTitleText: { className: "dp-title-btn" },
  container: { className: "dp-body" },
  table: { className: "dp-table" },
  tableHeaderCell: { className: "dp-weekday" },
  day: (o) => ({ className: cn("dp-day", o?.context.otherMonth && "is-other", o?.context.today && "is-today") }),
  dayLabel: (o) => ({
    className: cn("dp-day-label", o?.context.selected && "is-selected", o?.context.disabled && "is-disabled"),
  }),
  monthPicker: { className: "dp-months" },
  month: (o) => ({ className: cn("dp-cell", o?.context.selected && "is-selected") }),
  yearPicker: { className: "dp-years" },
  year: (o) => ({ className: cn("dp-cell", o?.context.selected && "is-selected") }),
  buttonbar: { className: "dp-footer" },
  todayButton: { root: { className: "dp-today" } },
  clearButton: { root: { className: "dp-clear-btn" } },
};

const common = {
  unstyled: true,
  showIcon: false,
  showButtonBar: false,
  showOnFocus: true,
  selectOtherMonths: true,
  icon: <i className="ti ti-calendar" aria-hidden="true" />,
  prevIcon: <i className="ti ti-chevron-left" aria-hidden="true" />,
  nextIcon: <i className="ti ti-chevron-right" aria-hidden="true" />,
  appendTo: document.body,
  pt,
} as const;

interface DatePickerProps {
  value: Date | null;
  onChange: (value: Date | null) => void;
  placeholder?: string;
  dateFormat?: string;
  minDate?: Date;
  maxDate?: Date;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
  /** Marks the input field invalid (`.fld.is-invalid`). */
  invalid?: boolean;
}

/** Single date (replaces flatpickr: plain field, calendar on focus, "26 Nov 2026" format). `dateFormat` uses PrimeReact tokens. */
export function DatePicker({ value, onChange, placeholder, dateFormat = "dd M yy", ariaLabel = "Date", id, className = "", invalid, ...rest }: DatePickerProps) {
  return (
    <Calendar
      {...common}
      {...rest}
      inputId={id}
      value={value}
      onChange={(e) => onChange((e.value as Date | null) ?? null)}
      dateFormat={dateFormat}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
      inputClassName={invalid ? "is-invalid" : undefined}
    />
  );
}

/** Same skin plus flatpickr's time row (.dpt-*, datetime.css). */
const ptTime: CalendarPassThroughOptions = {
  ...pt,
  timePicker: { className: "dpt" },
  hourPicker: { className: "dpt-col" },
  minutePicker: { className: "dpt-col" },
  ampmPicker: { className: "dpt-col dpt-ampm" },
  separatorContainer: { className: "dpt-sep" },
  incrementButton: { className: "dpt-btn" },
  decrementButton: { className: "dpt-btn" },
};

interface DateTimePickerProps {
  value: Date | null;
  onChange: (value: Date | null) => void;
  id?: string;
  ariaLabel?: string;
  placeholder?: string;
  /** Marks the field invalid (`.is-invalid` on the root). */
  invalid?: boolean;
}

/** Date + time (replaces flatpickr enableTime: calendar with a 12-hour time row, "26 Nov 2026, 10:30 AM" format). */
export function DateTimePicker({ value, onChange, id, ariaLabel = "Date and time", placeholder = "Select date and time", invalid }: DateTimePickerProps) {
  return (
    <Calendar
      {...common}
      pt={ptTime}
      showTime
      hourFormat="12"
      inputId={id}
      value={value}
      dateFormat="dd M yy,"
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={invalid ? "is-invalid" : ""}
      onChange={(e) => onChange((e.value as Date | null) ?? null)}
    />
  );
}

interface DateRangePickerProps {
  value: (Date | null)[] | null;
  onChange: (value: (Date | null)[] | null) => void;
  placeholder?: string;
  dateFormat?: string;
  ariaLabel?: string;
  className?: string;
}

/** Date range (replaces flatpickr mode: "range"). */
export function DateRangePicker({ value, onChange, placeholder = "Select range", dateFormat = "dd M yy", ariaLabel = "Date range", className = "" }: DateRangePickerProps) {
  return (
    <Calendar
      {...common}
      selectionMode="range"
      readOnlyInput
      numberOfMonths={1}
      value={value}
      onChange={(e) => onChange((e.value as (Date | null)[] | null) ?? null)}
      dateFormat={dateFormat}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
    />
  );
}
