import { HighlightStyle, LanguageDescription, syntaxHighlighting } from '@codemirror/language'
import { languages } from '@codemirror/language-data'
import type { Extension } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import CodeMirror from '@uiw/react-codemirror'
import { useEffect, useMemo, useState } from 'react'
import { LANGUAGES } from '../../../shared/languages.ts'

const highlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: [t.keyword, t.modifier, t.operatorKeyword], color: 'var(--config)' },
    { tag: [t.string, t.special(t.string), t.regexp], color: 'var(--command)' },
    { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--note)' },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.tagName], color: 'var(--code)' },
    { tag: [t.typeName, t.className, t.attributeName], color: 'var(--bookmark)' },
    { tag: [t.comment, t.meta], color: 'var(--muted)', fontStyle: 'italic' },
    { tag: t.heading, fontWeight: '600' },
    { tag: t.emphasis, fontStyle: 'italic' },
    { tag: t.strong, fontWeight: '700' },
  ]),
)

type Props = {
  value: string
  language: string
  label: string
  onChange?: (value: string) => void
  invalid?: boolean
  describedBy?: string
}

/** Sin `onChange` es de solo lectura. */
export default function CodeEditor({ value, language, label, onChange, invalid, describedBy }: Props) {
  const [mode, setMode] = useState<Extension | null>(null)
  useEffect(() => {
    let current = true
    const meta = LANGUAGES[language]
    const found = meta && LanguageDescription.matchLanguageName(languages, meta.mode ?? meta.label, false)
    setMode(null)
    found?.load().then(
      (support) => current && setMode(support),
      () => {}, // Sin resaltado el código se sigue leyendo.
    )
    return () => {
      current = false
    }
  }, [language])

  const extensions = useMemo(() => {
    const attributes: Record<string, string> = { 'aria-label': label }
    if (invalid) attributes['aria-invalid'] = 'true'
    if (describedBy) attributes['aria-describedby'] = describedBy
    // El contenido de solo lectura también recibe foco, para desplazarlo con el teclado.
    if (!onChange) attributes.tabindex = '0'
    return [highlight, EditorView.lineWrapping, EditorView.contentAttributes.of(attributes), ...(mode ? [mode] : [])]
  }, [mode, label, invalid, describedBy, !onChange])

  return (
    <div className={`code ${onChange ? 'code-editable' : ''}`}>
      <CodeMirror
        value={value}
        onChange={onChange}
        editable={Boolean(onChange)}
        readOnly={!onChange}
        theme="none"
        minHeight={onChange ? '16rem' : undefined}
        maxHeight="70vh"
        extensions={extensions}
        basicSetup={{ highlightActiveLine: Boolean(onChange), highlightActiveLineGutter: Boolean(onChange), foldGutter: false, autocompletion: false }}
      />
    </div>
  )
}
