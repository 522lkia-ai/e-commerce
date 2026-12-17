import type { RefObject } from "react";
import { plural } from "@/utils/format";

const TOOLS: Array<[cmd: string, label: string, icon: string] | null> = [
  ["bold", "Bold", "ti-bold"],
  ["italic", "Italic", "ti-italic"],
  ["underline", "Underline", "ti-underline"],
  null,
  ["insertUnorderedList", "Bulleted list", "ti-list"],
  ["insertOrderedList", "Numbered list", "ti-list-numbers"],
  ["removeFormat", "Clear formatting", "ti-clear-formatting"],
];

interface RichEditorProps {
  /** Ref to the editable element; the page reads innerHTML from it when saving. */
  areaRef: RefObject<HTMLDivElement | null>;
  charCount: number;
  onChange: () => void;
}

/** contentEditable description editor with the original toolbar (bold, italic, underline, lists, clear). */
export default function RichEditor({ areaRef, charCount, onChange }: RichEditorProps) {
  const run = (cmd: string) => {
    areaRef.current?.focus();
    document.execCommand(cmd, false);
    onChange();
  };
  return (
    <div className="editor">
      <div className="editor-bar" role="toolbar" aria-label="Formatting">
        {TOOLS.map((t, i) =>
          t ? (
            <button key={t[0]} type="button" className="ibtn" aria-label={t[1]} title={t[1]} onMouseDown={(e) => e.preventDefault()} onClick={() => run(t[0])}>
              <i className={`ti ${t[2]}`} />
            </button>
          ) : (
            <span key={`sep${i}`} className="mx-1 my-1.5 w-px bg-line" aria-hidden="true" />
          ),
        )}
        <span className="ml-auto self-center pr-2 text-[11px] text-muted">{plural(charCount, "character")}</span>
      </div>
      <div
        id="f-desc"
        ref={areaRef}
        className="editor-area"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Product description"
        data-placeholder="Describe the product: what it does, what is in the box, who it is for…"
        onInput={onChange}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
      />
    </div>
  );
}
