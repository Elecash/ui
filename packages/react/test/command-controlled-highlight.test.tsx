// @vitest-environment jsdom
import { command as commandPrimitive } from "@ui-sdk/core/command"
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { Command, CommandInput, CommandItem, CommandList } from "../src/command"
import { usePart, usePrimitive } from "../src/primitive"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let root: Root | undefined
let renders = 0

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const Row = React.memo(function Row({ value }: { value: string }) {
  return (
    <CommandItem value={value}>
      {() => {
        renders++
        return value
      }}
    </CommandItem>
  )
})

const rows = Array.from({ length: 20 }, (_, index) => (
  <Row key={index} value={`item-${index}`} />
))

function ControlledCommand() {
  const [value, setValue] = React.useState<string | null>("item-0")
  return (
    <Command value={value} onValueChange={setValue}>
      <CommandInput aria-label="Search" />
      <CommandList>{rows}</CommandList>
    </Command>
  )
}

test("a controlled highlight moves without rendering the items again", async () => {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () => root!.render(<ControlledCommand />))
  const input = document.querySelector("input")!
  input.focus()
  renders = 0
  await React.act(async () => {
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      })
    )
  })
  const highlighted = document.querySelector("[data-highlighted]")
  expect(highlighted?.textContent).toBe("item-1")
  expect(input.getAttribute("aria-activedescendant")).toBe(highlighted?.id)
  expect(renders).toBe(0)
})

function Highlighted({
  value,
  children,
}: {
  value: string | null
  children: React.ReactNode
}) {
  const command = usePrimitive(commandPrimitive, {
    value,
    onValueChange: () => {},
  })
  const content = (
    <>
      <output>{command.state.value}</output>
      {children}
    </>
  )
  return usePart(command, "root", {}, { children: content })
}

test("a custom root renders the controlled highlight its options give", async () => {
  let highlight: (value: string) => void = () => {}
  function App() {
    const [value, setValue] = React.useState<string | null>("item-0")
    highlight = setValue
    return (
      <Highlighted value={value}>
        <CommandInput aria-label="Search" />
        <CommandList>{rows}</CommandList>
      </Highlighted>
    )
  }
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () => root!.render(<App />))
  renders = 0
  await React.act(async () => highlight("item-2"))
  expect(document.querySelector("output")?.textContent).toBe("item-2")
  expect(document.querySelector("[data-highlighted]")?.textContent).toBe(
    "item-2"
  )
  expect(renders).toBe(0)
})

test("a controlled highlight from a render that never commits stays out of the handle", async () => {
  const HandleContext = React.createContext<
    ReturnType<typeof usePrimitive<typeof commandPrimitive>> | undefined
  >(undefined)
  let rerender: () => void = () => {}
  const Reader = React.memo(function Reader() {
    const [, setCount] = React.useState(0)
    rerender = () => setCount((count) => count + 1)
    const command = React.useContext(HandleContext)!
    return <span id="reader">{command.state.value}</span>
  })
  const never = new Promise<never>(() => {})
  function Suspends({ when }: { when: boolean }) {
    if (when) {
      React.use(never)
    }
    return null
  }
  let update: (value: string) => void = () => {}
  let committed:
    ReturnType<typeof usePrimitive<typeof commandPrimitive>> | undefined
  function Root({ value, suspend }: { value: string; suspend: boolean }) {
    const command = usePrimitive(commandPrimitive, {
      value,
      onValueChange: () => {},
    })
    React.useLayoutEffect(() => {
      committed = command
    })
    return (
      <HandleContext.Provider value={command}>
        <Reader />
        <React.Suspense fallback={null}>
          <Suspends when={suspend} />
        </React.Suspense>
      </HandleContext.Provider>
    )
  }
  function App() {
    const [value, setValue] = React.useState("item-0")
    const [suspend, setSuspend] = React.useState(false)
    update = (next) =>
      React.startTransition(() => {
        setValue(next)
        setSuspend(true)
      })
    return <Root value={value} suspend={suspend} />
  }
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () => root!.render(<App />))
  await React.act(async () => update("item-2"))
  await React.act(async () => rerender())
  expect(committed?.state.value).toBe("item-0")
  expect(document.querySelector("#reader")?.textContent).toBe("item-0")
})
