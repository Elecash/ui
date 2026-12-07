import * as React from "react"
import {
  createColorScheme,
  definePrimitive,
  type ColorSchemeState,
  type ColorSchemeValue,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon, FileCodeIcon } from "lucide-react"

const themes: { value: ColorSchemeValue; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

const snippet = `// Say hello to a guest
function greet(name, hour) {
  if (hour < 12) {
    return \`Morning, \${name}!\`
  }
  return \`Hello, \${name}!\`
}

greet("Maya", 9)`

const syntax =
  /(\/\/.*)|("[^"]*"?|`[^`]*`?)|\b(const|let|function|return|if|else)\b|\b(\d+)\b|(\w+)(?=\()/g

const tokens = ["comment", "string", "keyword", "number", "call"]

function highlight(line: string) {
  const parts: React.ReactNode[] = []
  let end = 0
  for (const match of line.matchAll(syntax)) {
    parts.push(line.slice(end, match.index))
    const group = match.slice(1).findIndex(Boolean)
    parts.push(
      <span key={match.index} data-token={tokens[group]}>
        {match[0]}
      </span>
    )
    end = match.index + match[0].length
  }
  parts.push(line.slice(end))
  return parts
}

const editorScheme = createColorScheme({ defaultValue: "dark" })

type CodepadState = {
  colorScheme: ColorSchemeState
  code: string
}

const codepad = definePrimitive({
  name: "codepad",
  state: (): CodepadState => ({
    colorScheme: editorScheme.initialState,
    code: snippet,
  }),
  api: (context) => ({
    write(code: string) {
      context.store.set({ code })
    },
  }),
  slots: (slot) => ({
    root: slot<object, { colorScheme: ColorSchemeState; code: string }>({
      state: (state) => ({ colorScheme: state.colorScheme, code: state.code }),
      attrs: (state) => ({ "data-color-scheme": state.colorScheme.value }),
      bind: (_el, part) => editorScheme.follow(part.store, "colorScheme"),
    }),
    input: slot({
      attrs: () => ({
        spellcheck: "false",
        autocapitalize: "off",
        autocomplete: "off",
      }),
      on: {
        input: (event, { api }) =>
          api.write((event.target as HTMLTextAreaElement).value),
      },
    }),
  }),
})

const parts = createParts(codepad, { root: "div", input: "textarea" })

const Codepad = parts.Root

const CodepadInput = parts.Input

function Example() {
  return (
    <Codepad role="group" aria-label="Code editor">
      {({ colorScheme, code }) => (
        <>
          <div data-slot="codepad-bar">
            <span data-slot="codepad-file">
              <FileCodeIcon aria-hidden="true" />
              greet.js
            </span>
            <Select
              items={themes}
              value={colorScheme.value}
              onValueChange={(next, details) =>
                next && editorScheme.set(next, details)
              }
            >
              <SelectLabel>Theme</SelectLabel>
              <SelectTrigger data-size="sm">
                <SelectValue />
                <ChevronDownIcon />
              </SelectTrigger>
              <SelectContent align="end">
                {themes.map((theme) => (
                  <SelectItem key={theme.value} value={theme.value}>
                    {theme.label}
                    <SelectItemIndicator>
                      <CheckIcon />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div data-slot="codepad-body">
            <pre aria-hidden="true">
              {code.split("\n").map((line, index) => (
                <span key={index} data-slot="codepad-line">
                  {highlight(line)}
                </span>
              ))}
            </pre>
            <CodepadInput aria-label="Code" defaultValue={snippet} />
          </div>
        </>
      )}
    </Codepad>
  )
}

export {
  Codepad,
  codepad,
  CodepadInput,
  type CodepadState,
  editorScheme,
  Example,
}
