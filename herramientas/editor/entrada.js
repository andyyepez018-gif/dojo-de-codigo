// Lo que el laboratorio usa de CodeMirror 6. `npm run build` lo empaqueta en ../../vendor/editor.js (window.CM).
export { EditorState, Compartment, StateEffect, StateField, EditorSelection } from '@codemirror/state';
export { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, dropCursor,
  rectangularSelection, crosshairCursor, highlightSpecialChars, placeholder, Decoration, ViewPlugin, showPanel, WidgetType, MatchDecorator } from '@codemirror/view';
export { defaultKeymap, history, historyKeymap, indentWithTab, toggleComment, undo, redo, selectAll } from '@codemirror/commands';
export { searchKeymap, highlightSelectionMatches, openSearchPanel, search, SearchQuery, setSearchQuery } from '@codemirror/search';
export { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap, completeFromList, snippetCompletion, startCompletion } from '@codemirror/autocomplete';
export { lintGutter, linter, lintKeymap, setDiagnostics, forEachDiagnostic } from '@codemirror/lint';
export { indentOnInput, bracketMatching, foldGutter, foldKeymap, syntaxHighlighting, HighlightStyle, StreamLanguage, indentUnit,
  LanguageSupport, syntaxTree } from '@codemirror/language';
export { tags } from '@lezer/highlight';
export { html } from '@codemirror/lang-html';
export { css } from '@codemirror/lang-css';
export { javascript, esLint } from '@codemirror/lang-javascript';
export { php } from '@codemirror/lang-php';
export { python } from '@codemirror/lang-python';
export { cpp } from '@codemirror/lang-cpp';
