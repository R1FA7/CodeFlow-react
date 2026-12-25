import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { indentUnit } from "@codemirror/language";
import { oneDark } from "@codemirror/theme-one-dark";
import CodeMirror, { EditorView, keymap, Prec } from "@uiw/react-codemirror";
import { useEffect, useMemo, useRef } from "react";
import { useTheme } from "../hooks/useTheme";

const SYNTAX = { cpp, java, js: javascript, py: python };

const look = EditorView.theme({
  "&": { height: "100%", fontSize: "var(--code-size)", backgroundColor: "var(--surface)" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.6" },
  ".cm-gutters": { backgroundColor: "var(--surface)", borderRight: "1px solid var(--line)", color: "var(--muted)" },
  "&.cm-focused": { outline: "none" },
});

/** onRun is Ctrl+Enter and onSubmit is Ctrl+Shift+Enter (Cmd on a Mac). */
export const Editor = ({ code, language, onChange, onRun, onSubmit, readOnly = false, label = "Code" }) => {
  const { theme } = useTheme();
  const actions = useRef({});
  useEffect(() => { actions.current = { onRun, onSubmit }; });

  const extensions = useMemo(() => {
    const act = (name) => () => {
      actions.current[name]?.();
      return true;
    };
    return [
      look,
      indentUnit.of("    "),
      EditorView.contentAttributes.of({ "aria-label": label }),
      SYNTAX[language]?.() ?? [],
      // Ahead of the editor's own keys, which would insert a blank line.
      Prec.highest(keymap.of([
        { key: "Mod-Shift-Enter", run: act("onSubmit") },
        { key: "Mod-Enter", run: act("onRun") },
      ])),
    ];
  }, [language, label]);

  return (
    <CodeMirror
      className="editor"
      value={code}
      height="100%"
      theme={theme === "dark" ? oneDark : "light"}
      extensions={extensions}
      onChange={onChange}
      readOnly={readOnly}
      basicSetup={{ tabSize: 4, crosshairCursor: false, rectangularSelection: false }}
    />
  );
};
