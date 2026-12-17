import { useState, type InputHTMLAttributes } from "react";

interface CommitInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string;
  /** Called like a native `change` event: on blur or Enter, only when the text differs. Return false to revert. */
  onCommit: (value: string) => boolean | void;
}

/** Text input that edits locally and commits on blur/Enter (the template used the DOM `change` event). */
export default function CommitInput({ value, onCommit, onKeyDown, onBlur, ...rest }: CommitInputProps) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) { setSeen(value); setText(value); }
  const commit = () => {
    if (text === value) return;
    if (onCommit(text) === false) setText(value);
  };
  return (
    <input
      {...rest}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={(e) => { commit(); onBlur?.(e); }}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } onKeyDown?.(e); }}
    />
  );
}
