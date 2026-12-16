import { closeHistory } from "@tiptap/pm/history";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import DOMPurify from "dompurify";
import { useEffect, useState, useMemo } from "react";
import {
  LuEllipsis,
  LuBold,
  LuItalic,
  LuUnderline,
  LuStrikethrough,
  LuHeading1,
  LuHeading2,
  LuList,
  LuListOrdered,
  LuListChecks,
  LuQuote,
  LuCode,
  LuSquareCode,
  LuLink,
  LuUndo2,
  LuRedo2,
} from "react-icons/lu";
import type { Note } from "./api";

function sanitize(html: string) {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "del",
      "h1",
      "h2",
      "h3",
      "ul",
      "ol",
      "li",
      "blockquote",
      "pre",
      "code",
      "a",
      "label",
      "span",
      "div",
      "input",
      "hr",
    ],
    ALLOWED_ATTR: [
      "href",
      "start",
      "type",
      "checked",
      "data-type",
      "data-checked",
    ],
    // These are checklist state and ordered-list numbering, never URL attributes.
    ADD_URI_SAFE_ATTR: [
      "data-type",
      "data-checked",
      "start",
      "checked",
      "type",
    ],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: /^(?:https?:\/\/|mailto:)/i,
  });
}
function validLink(value: string) {
  try {
    return /^(?:https?:\/\/|mailto:)/i.test(value) && !!new URL(value);
  } catch {
    return false;
  }
}
export default function Writing({
  initial,
  locked,
  onChange,
}: {
  initial: Note;
  locked: boolean;
  onChange: (patch: Partial<Note>) => void;
}) {
  const [more, setMore] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const extensions = useMemo(
    () => [
      StarterKit.configure({
        trailingNode: false,
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: false,
          linkOnPaste: false,
          isAllowedUri: validLink,
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    [],
  );
  const content = useMemo(
    () =>
      initial.html
        ? sanitize(initial.html)
        : {
            type: "doc",
            content: initial.body.split(/\r?\n/).map((text) => ({
              type: "paragraph",
              content: text ? [{ type: "text", text }] : [],
            })),
          },
    [initial],
  );
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content,
    parseOptions: { preserveWhitespace: "full" },
    editable: !locked,
    editorProps: {
      transformPastedHTML: sanitize,
      attributes: {
        role: "textbox",
        "aria-label": "Note body",
        "aria-multiline": "true",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor }) =>
      onChange({
        body: editor.getText({ blockSeparator: "\n" }),
        html: editor.getHTML(),
      }),
  });
  useEffect(() => {
    editor?.setEditable(!locked, false);
  }, [editor, locked]);
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            strike: e.isActive("strike"),
            h1: e.isActive("heading", { level: 1 }),
            h2: e.isActive("heading", { level: 2 }),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            check: e.isActive("taskList"),
            quote: e.isActive("blockquote"),
            code: e.isActive("code"),
            block: e.isActive("codeBlock"),
            link: e.isActive("link"),
          }
        : null,
  });
  if (!editor) return <div className="tools" />;
  const chain = () => {
    const { from, to } = editor.state.selection;
    // Each toolbar action should undo independently of adjacent typing or formatting.
    const command = editor
      .chain()
      .focus()
      .command(({ tr }) => {
        closeHistory(tr);
        return true;
      });
    // Ctrl+A includes document boundaries. Use text positions so block commands
    // can lift the last wrapper when the entire document is selected.
    return from === 0 && to === editor.state.doc.content.size
      ? command.setTextSelection({ from, to })
      : command;
  };
  const buttons = [
    ["Bold", LuBold, active?.bold, () => chain().toggleBold().run()],
    ["Italic", LuItalic, active?.italic, () => chain().toggleItalic().run()],
    [
      "Underline",
      LuUnderline,
      active?.underline,
      () => chain().toggleUnderline().run(),
    ],
    [
      "Strikethrough",
      LuStrikethrough,
      active?.strike,
      () => chain().toggleStrike().run(),
    ],
    [
      "Heading 1",
      LuHeading1,
      active?.h1,
      () => chain().toggleHeading({ level: 1 }).run(),
    ],
    [
      "Heading 2",
      LuHeading2,
      active?.h2,
      () => chain().toggleHeading({ level: 2 }).run(),
    ],
    [
      "Bullet list",
      LuList,
      active?.bullet,
      () => chain().toggleBulletList().run(),
    ],
    [
      "Numbered list",
      LuListOrdered,
      active?.ordered,
      () => chain().toggleOrderedList().run(),
    ],
    [
      "Checklist",
      LuListChecks,
      active?.check,
      () => chain().toggleTaskList().run(),
    ],
    [
      "Blockquote",
      LuQuote,
      active?.quote,
      () => chain().toggleBlockquote().run(),
    ],
    ["Inline code", LuCode, active?.code, () => chain().toggleCode().run()],
    [
      "Code block",
      LuSquareCode,
      active?.block,
      () => chain().toggleCodeBlock().run(),
    ],
    [
      "Link",
      LuLink,
      active?.link,
      () => setUrl(editor.getAttributes("link").href || ""),
    ],
    ["Undo", LuUndo2, undefined, () => editor.chain().focus().undo().run()],
    ["Redo", LuRedo2, undefined, () => editor.chain().focus().redo().run()],
  ] as const;
  return (
    <>
      {!locked && (
        <div
          className={"tools" + (more ? " show-more" : "")}
          role="group"
          aria-label="Text formatting"
        >
          {buttons.map(([label, Icon, pressed, run]) => (
            <button
              title={label}
              aria-label={label}
              key={label}
              aria-pressed={pressed}
              onMouseDown={(e) => e.preventDefault()}
              onClick={run}
            >
              <Icon />
            </button>
          ))}
          <button
            className="toggle-tools"
            aria-label="More formatting"
            aria-expanded={more}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setMore(!more)}
          >
            <LuEllipsis />
          </button>
        </div>
      )}
      {url !== null && !locked && (
        <form
          className="link-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!validLink(url)) return;
            const command = chain().extendMarkRange("link");
            if (editor.state.selection.empty && !active?.link)
              command
                .insertContent({
                  type: "text",
                  text: url,
                  marks: [{ type: "link", attrs: { href: url } }],
                })
                .run();
            else command.setLink({ href: url }).run();
            setUrl(null);
          }}
        >
          <input
            autoFocus
            type="url"
            required
            aria-label="Link URL"
            placeholder="https://…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button disabled={!validLink(url)}>Apply</button>
          {active?.link && validLink(url) && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              Open link
            </a>
          )}
          {active?.link && (
            <button
              type="button"
              onClick={() => {
                chain().extendMarkRange("link").unsetLink().run();
                setUrl(null);
              }}
            >
              Remove
            </button>
          )}
          <button type="button" onClick={() => setUrl(null)}>
            Cancel
          </button>
        </form>
      )}
      <EditorContent editor={editor} className="writing" />
    </>
  );
}
