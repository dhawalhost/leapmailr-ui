'use client';

import { useEffect, useRef } from 'react';
import { html } from '@codemirror/lang-html';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { type Diagnostic, setDiagnostics } from '@codemirror/lint';
import { EditorState } from '@codemirror/state';
import { Decoration, EditorView, MatchDecorator, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { basicSetup } from 'codemirror';

export interface Problem { part: string; line?: number; message: string }

const colors = HighlightStyle.define([
  { tag: [tags.tagName, tags.angleBracket], color: 'var(--primary)' },
  { tag: tags.attributeName, color: 'var(--warning)' },
  { tag: [tags.comment, tags.processingInstruction], color: 'var(--muted-foreground)' },
]);

const theme = EditorView.theme({
  '&': { height: '34rem', fontSize: '14px', color: 'var(--foreground)', backgroundColor: 'transparent' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', lineHeight: '1.6' },
  '.cm-content': { caretColor: 'var(--foreground)' },
  '.cm-cursor': { borderLeftColor: 'var(--foreground)' },
  '.cm-gutters': { backgroundColor: 'var(--card)', color: 'var(--muted-foreground)', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'color-mix(in srgb, var(--muted) 60%, transparent)' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'color-mix(in srgb, var(--primary) 25%, transparent)' },
  '.cm-tooltip, .cm-panels': { backgroundColor: 'var(--card)', color: 'var(--foreground)', border: '1px solid var(--border)' },
  '.cm-detail': { backgroundColor: 'color-mix(in srgb, var(--relay) 28%, transparent)', borderRadius: '3px' },
});

/** Marks {{details}}, which the HTML colors know nothing about. */
const matcher = new MatchDecorator({ regexp: /\{\{.*?\}\}/g, decoration: Decoration.mark({ class: 'cm-detail' }) });
const details = ViewPlugin.fromClass(class {
  marks: DecorationSet;
  constructor(view: EditorView) { this.marks = matcher.createDeco(view); }
  update(u: ViewUpdate) { this.marks = matcher.updateDeco(u, this.marks); }
}, { decorations: (v) => v.marks });

/** Text with line numbers and colors. A problem is marked on its line. */
export function CodeEditor({ label, value, language, problem, onChange }: { label: string; value: string; language: 'html' | 'text'; problem?: Problem | null; onChange: (value: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const change = useRef(onChange);
  const start = useRef(value);
  useEffect(() => { change.current = onChange; });

  useEffect(() => {
    const v = new EditorView({
      parent: box.current!,
      state: EditorState.create({
        doc: start.current,
        extensions: [
          basicSetup, language === 'html' ? html() : [], theme, syntaxHighlighting(colors), details, EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': label }),
          EditorView.updateListener.of((u) => { if (u.docChanged) change.current(u.state.doc.toString()); }),
        ],
      }),
    });
    view.current = v;
    return () => v.destroy();
  }, [label, language]);

  useEffect(() => { // a restored version or draft
    const v = view.current;
    start.current = value;
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  const { line, message } = problem ?? {};
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const found: Diagnostic[] = [];
    if (message && line && line <= v.state.doc.lines) {
      const at = v.state.doc.line(line);
      found.push({ from: at.from, to: at.to, severity: 'error', message });
    }
    v.dispatch(setDiagnostics(v.state, found));
  }, [line, message, language]);

  return <div ref={box} className="overflow-hidden rounded-xl border bg-card focus-within:ring-2 focus-within:ring-ring" />;
}
