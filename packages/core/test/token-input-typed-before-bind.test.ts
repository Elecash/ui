// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import {
  createTokenView,
  renderStaticHtml,
} from "../src/components/token-input/token-input-view"
import type { TokenInputValue } from "../src/components/token-input/token-input-model"

const ada = { type: "mention", value: "ada", label: "@ada", id: "a" }
const value: TokenInputValue = ["Hi ", ada, " there\n"]

let editor: HTMLElement

const viewOf = (el: HTMLElement) =>
  createTokenView(el, {
    describe: () => "mention",
    customContent: () => false,
    onHosts: () => {},
  })

// The server's markup, as the browser parses it from the page.
function serverRender(rendered: TokenInputValue) {
  editor.innerHTML = renderStaticHtml(rendered)
}

beforeEach(() => {
  editor = document.createElement("div")
  document.body.append(editor)
})

afterEach(() => {
  editor.remove()
  vi.restoreAllMocks()
})

test("the server's markup, untouched, reads nothing", () => {
  serverRender(value)
  expect(viewOf(editor).typedBeforeBind(value)).toBeUndefined()
})

const bob = { type: "mention", value: "bob", label: "@bob", id: "b" }

test.each([
  ["text", ["Hi"]],
  ["text ending in a new line", ["one\ntwo\n"]],
  ["carriage returns", ["one\r\ntwo\rthree"]],
  ["markup characters", ['<b>&amp;"x"</b>']],
  ["a lone token", [ada]],
  ["two tokens side by side", [ada, bob]],
  ["tokens between text", ["a ", ada, " b ", bob, " c"]],
  ["a token with an empty label", ["a ", { ...ada, label: "" }]],
  [
    "a token whose label and type hold markup characters",
    [{ ...ada, type: 'x"<y>', label: "<&>\r\n" }],
  ],
] satisfies [string, TokenInputValue][])(
  "the server's markup for %s, untouched, reads nothing",
  (_, rendered) => {
    serverRender(rendered)
    expect(viewOf(editor).typedBeforeBind(rendered)).toBeUndefined()
  }
)

test("text typed into the server's markup reads, with its tokens", () => {
  serverRender(value)
  editor.firstChild!.textContent = "Hello "
  expect(viewOf(editor).typedBeforeBind(value)).toEqual([
    "Hello ",
    ada,
    " there\n",
  ])
})

test("a host deleted from the server's markup reads without its token", () => {
  serverRender(value)
  editor.querySelector('[data-slot="token-input-host"]')!.remove()
  expect(viewOf(editor).typedBeforeBind(value)).toEqual(["Hi ", " there\n"])
})

test("an empty editor reads nothing", () => {
  expect(viewOf(editor).typedBeforeBind(value)).toBeUndefined()
})

test("hosts a view bound before left read nothing", () => {
  viewOf(editor).render(value)
  editor.append("typed")
  expect(viewOf(editor).typedBeforeBind(value)).toBeUndefined()
})

test("checking for text typed before bind neither writes nor reads markup", () => {
  serverRender(value)
  const typedInto = editor.cloneNode(true) as HTMLElement
  typedInto.firstChild!.textContent = "Hello "
  const descriptor = Object.getOwnPropertyDescriptor(
    Element.prototype,
    "innerHTML"
  )!
  const set = vi.fn()
  const get = vi.fn()
  Object.defineProperty(Element.prototype, "innerHTML", {
    ...descriptor,
    set,
    get,
  })
  try {
    expect(viewOf(editor).typedBeforeBind(value)).toBeUndefined()
    expect(viewOf(typedInto).typedBeforeBind(value)).toBeDefined()
  } finally {
    Object.defineProperty(Element.prototype, "innerHTML", descriptor)
  }
  expect(set).not.toHaveBeenCalled()
  expect(get).not.toHaveBeenCalled()
})
