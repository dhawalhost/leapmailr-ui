'use client';

import { useEffect, useId, useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { mergeAttributes, Node, nodeInputRule, nodePasteRule } from '@tiptap/core';
import { type Editor, EditorContent, type Extensions, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { AlignCenter, AlignLeft, AlignRight, Bold, Braces, Italic, Link2, List, ListOrdered, type LucideIcon, Underline } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type Align, type Doc, docOf } from '@/lib/email/design';
import { safeLink } from '@/lib/email/render';

/** A detail such as {{name}}, shown as a small tag. Typing the braces works too. */
const Variable = Node.create({
  name: 'variable',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ name: { default: '' }, fallback: { default: '' } }),
  parseHTML: () => [{ tag: 'span[data-variable]', getAttrs: (el) => ({ name: el.textContent, fallback: el.getAttribute('data-fallback') ?? '' }) }],
  renderHTML: ({ node, HTMLAttributes }) => ['span', mergeAttributes({ 'data-variable': '', 'data-fallback': node.attrs.fallback }, HTMLAttributes, { name: null, fallback: null }), node.attrs.name],
  renderText: ({ node }) => `{{${node.attrs.name}}}`,
  addInputRules() {
    return [nodeInputRule({ find: /(\{\{\s*\.?([A-Za-z_]\w*)\s*\}\})$/, type: this.type, getAttributes: (m) => ({ name: m[2] }) })];
  },
  addPasteRules() {
    return [nodePasteRule({ find: /\{\{\s*\.?([A-Za-z_]\w*)\s*\}\}/g, type: this.type, getAttributes: (m) => ({ name: m[1] }) })];
  },
});

const off = { heading: false, blockquote: false, code: false, codeBlock: false, horizontalRule: false } as const;
const textKit: Extensions = [StarterKit.configure({ ...off, link: { openOnClick: false, autolink: false } }), Variable];
const headingKit: Extensions = [StarterKit.configure({ ...off, bulletList: false, orderedList: false, listItem: false, listKeymap: false, link: { openOnClick: false, autolink: false } }), Variable];
const lineKit: Extensions = [
  StarterKit.configure({ ...off, document: false, hardBreak: false, bulletList: false, orderedList: false, listItem: false, listKeymap: false, bold: false, italic: false, strike: false, underline: false, link: false }),
  Node.create({ name: 'doc', topNode: true, content: 'paragraph' }),
  Variable,
];

const menu = 'z-50 max-h-72 w-60 overflow-y-auto rounded-xl border bg-popover p-1.5';

/** Picks a detail that other parts of the email use, or a new one. */
export function VariableMenu({ names, onPick, children }: { names: string[]; onPick: (name: string) => void; children: React.ReactNode }) {
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState(false);
  const clean = typed.trim().replace(/[\s-]+/g, '_').replace(/\W/g, '').replace(/^\d+/, '');
  const pick = (name: string) => {
    if (!name) return;
    setOpen(false);
    setTyped('');
    onPick(name);
  };
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className={menu} onCloseAutoFocus={(e) => e.preventDefault()}>
          {names.map((name) => (
            <DropdownMenu.Item key={name} onSelect={() => pick(name)} className="cursor-pointer truncate rounded-md px-2.5 py-1.5 text-[15px] outline-none data-[highlighted]:bg-muted">{name}</DropdownMenu.Item>
          ))}
          {/* Menu items catch letters to jump around, so typing must not reach the menu. */}
          <div className={`flex gap-1.5 p-1 ${names.length ? 'mt-1 border-t pt-2' : ''}`} onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); pick(clean); } }}>
            <Input aria-label="New detail" placeholder="New, such as city" value={typed} onChange={(e) => setTyped(e.target.value)} className="h-8 text-sm" />
            <Button type="button" size="sm" disabled={!clean} onClick={() => pick(clean)}>Add</Button>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const Tool = ({ icon: Icon, label, on, run }: { icon: LucideIcon; label: string; on?: boolean; run: () => void }) => (
  <button type="button" aria-label={label} title={label} aria-pressed={on} onMouseDown={(e) => e.preventDefault()} onClick={run}
    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors ${on ? 'bg-primary/15 text-primary' : 'text-foreground hover:bg-muted'}`}>
    <Icon className="h-4 w-4" aria-hidden />
  </button>
);

function Toolbar({ editor, lists, align, onAlign, names }: { editor: Editor; lists: boolean; align?: Align; onAlign?: (align: Align) => void; names: string[] }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), link: e.isActive('link'), href: String(e.getAttributes('link').href ?? ''),
      bullets: e.isActive('bulletList'), numbers: e.isActive('orderedList'), empty: e.state.selection.empty,
      variable: e.isActive('variable') ? (e.getAttributes('variable') as { name: string; fallback: string }) : null,
    }),
  });
  const [link, setLink] = useState<string | null>(null);
  const chain = () => editor.chain().focus();

  const saveLink = () => {
    const href = safeLink(link ?? '');
    if (href) {
      if (state.empty && !state.link) chain().insertContent({ type: 'text', text: link!.trim(), marks: [{ type: 'link', attrs: { href } }] }).run();
      else chain().extendMarkRange('link').setLink({ href }).run();
    } else chain().extendMarkRange('link').unsetLink().run();
    setLink(null);
  };

  if (state.variable) {
    return (
      <div className="flex items-center gap-2 px-1.5 text-sm">
        <label className="flex items-center gap-2 whitespace-nowrap">If {state.variable.name} is empty
          <Input value={state.variable.fallback} placeholder="write nothing" className="h-8 w-36 text-sm"
            onChange={(e) => editor.commands.updateAttributes('variable', { fallback: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); editor.commands.focus(editor.state.selection.to); } }} />
        </label>
      </div>
    );
  }
  if (link !== null) {
    return (
      <div className="flex items-center gap-1.5 px-1">
        <Input autoFocus aria-label="Link address" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} className="h-8 w-52 text-sm"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveLink(); } if (e.key === 'Escape') setLink(null); }} />
        <Button type="button" size="sm" onClick={saveLink}>{link.trim() ? 'Link' : 'Remove'}</Button>
      </div>
    );
  }
  return (
    <>
      <VariableMenu names={names} onPick={(name) => chain().insertContent({ type: 'variable', attrs: { name } }).run()}>
        <button type="button" onMouseDown={(e) => e.preventDefault()} className="flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-medium hover:bg-muted"><Braces className="h-4 w-4" aria-hidden />Detail</button>
      </VariableMenu>
      <Tool icon={Bold} label="Bold" on={state.bold} run={() => chain().toggleBold().run()} />
      <Tool icon={Italic} label="Italic" on={state.italic} run={() => chain().toggleItalic().run()} />
      <Tool icon={Underline} label="Underline" on={state.underline} run={() => chain().toggleUnderline().run()} />
      <Tool icon={Link2} label="Link" on={state.link} run={() => setLink(state.href)} />
      {lists && <Tool icon={List} label="Bullets" on={state.bullets} run={() => chain().toggleBulletList().run()} />}
      {lists && <Tool icon={ListOrdered} label="Numbers" on={state.numbers} run={() => chain().toggleOrderedList().run()} />}
      {onAlign && ([['left', AlignLeft], ['center', AlignCenter], ['right', AlignRight]] as const).map(([value, icon]) => (
        <Tool key={value} icon={icon} label={`Align ${value}`} on={align === value} run={() => onAlign(value)} />
      ))}
    </>
  );
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Formatted text, edited in place on the email. `at` is where the click that opened it was. */
export function RichText({ label, doc, heading = false, align, onAlign, names, at, onChange }: {
  label: string;
  doc: Doc;
  heading?: boolean;
  align?: Align;
  onAlign?: (align: Align) => void;
  names: string[];
  at?: { x: number; y: number } | null;
  onChange: (doc: Doc) => void;
}) {
  const change = useRef(onChange);
  useEffect(() => { change.current = onChange; });
  const editor = useEditor({
    extensions: heading ? headingKit : textKit,
    content: doc,
    immediatelyRender: false,
    editorProps: { attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, class: 'outline-none' } },
    onUpdate: ({ editor: e }) => change.current(e.getJSON() as Doc),
  });

  useEffect(() => {
    if (!editor || !at) return;
    const pos = editor.view.posAtCoords({ left: at.x, top: at.y })?.pos;
    editor.commands.focus(pos ?? 'end');
  }, [editor, at]);
  useEffect(() => { // undo, outside this text. While typing, `doc` can be a letter behind.
    if (editor && !editor.isFocused && !same(editor.getJSON(), doc)) editor.commands.setContent(doc, { emitUpdate: false });
  }, [editor, doc]);

  if (!editor) return null;
  return (
    <>
      <div role="toolbar" aria-label="Formatting" className="rich-toolbar absolute -top-12 left-0 z-20 flex w-max max-w-[calc(100vw-5rem)] items-center gap-0.5 overflow-x-auto rounded-lg border bg-popover p-1 font-sans text-base text-foreground">
        <Toolbar editor={editor} lists={!heading} align={align} onAlign={onAlign} names={names} />
      </div>
      <EditorContent editor={editor} />
    </>
  );
}

const lineText = (doc: Doc): string => (doc.content?.[0]?.content ?? []).map((n) => (n.type === 'variable' ? `{{${n.attrs?.name}}}` : n.text ?? '')).join('');

/** A single line, such as the subject, where details show as tags too. */
export function LineField({ label, hint, value, names, placeholder, required, hideLabel, onChange }: {
  label: string;
  hint?: React.ReactNode;
  value: string;
  names: string[];
  placeholder?: string;
  required?: boolean;
  hideLabel?: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const change = useRef(onChange);
  useEffect(() => { change.current = onChange; });
  const editor = useEditor({
    extensions: lineKit,
    content: docOf(value),
    immediatelyRender: false,
    editorProps: {
      attributes: { role: 'textbox', 'aria-labelledby': id, ...(required ? { 'aria-required': 'true' } : {}), ...(hint ? { 'aria-describedby': `${id}-note` } : {}), class: 'line-field' },
      transformPastedText: (text) => text.replace(/\s*\n\s*/g, ' '),
    },
    onUpdate: ({ editor: e }) => change.current(lineText(e.getJSON() as Doc)),
  });
  useEffect(() => {
    if (editor && !editor.isFocused && lineText(editor.getJSON() as Doc) !== value) editor.commands.setContent(docOf(value), { emitUpdate: false });
  }, [editor, value]);

  return (
    <div>
      <Label id={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block'} onClick={() => editor?.commands.focus('end')}>{label}</Label>
      <div className="relative flex min-h-10 rounded-lg border border-input bg-card focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
        <EditorContent editor={editor} className="min-w-0 flex-1" />
        {!value && placeholder && <span aria-hidden className="pointer-events-none absolute left-3 top-2 text-muted-foreground/80">{placeholder}</span>}
        <VariableMenu names={names} onPick={(name) => editor?.chain().focus().insertContent({ type: 'variable', attrs: { name } }).run()}>
          <button type="button" aria-label={`Add a detail to ${label.toLowerCase()}`} title="Add a detail" className="m-[3px] flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><Braces className="h-4 w-4" aria-hidden /></button>
        </VariableMenu>
      </div>
      {hint && <p id={`${id}-note`} className="mt-1.5 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
