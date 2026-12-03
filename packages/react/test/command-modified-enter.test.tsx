// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test, vi } from "vitest"
import { Command, CommandInput, CommandItem, CommandList } from "../src/command"
import { useShortcut } from "../src/shortcuts"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.scrollIntoView ??= () => {}

test("a modified Enter in the search reaches a shortcut that claims it, and runs the command otherwise", async () => {
  const copy = vi.fn()
  const save = vi.fn()
  const submit = vi.fn()
  function Page() {
    useShortcut("ctrl+shift+enter", submit)
    return (
      <Command aria-label="Commands">
        <CommandInput aria-label="Search" />
        <CommandList>
          <CommandItem value="copy" onSelect={copy}>
            Copy
          </CommandItem>
          <CommandItem value="save" shortcut="ctrl+enter" onSelect={save}>
            Save
          </CommandItem>
        </CommandList>
      </Command>
    )
  }
  const root = createRoot(
    document.body.appendChild(document.createElement("div"))
  )
  act(() => root.render(<Page />))
  const input = document.querySelector<HTMLInputElement>("input")!
  await act(async () => {
    input.focus()
    await new Promise((done) => setTimeout(done))
  })
  const press = (init: KeyboardEventInit) =>
    act(
      () =>
        void input.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
            cancelable: true,
            ...init,
          })
        )
    )
  press({ ctrlKey: true })
  press({ ctrlKey: true, shiftKey: true })
  expect([copy, save, submit].map((fn) => fn.mock.calls.length)).toEqual([
    0, 1, 1,
  ])
  press({})
  press({ metaKey: true })
  expect(copy).toHaveBeenCalledTimes(2)
  expect(copy.mock.lastCall?.[0].metaKey).toBe(true)
  act(() => root.unmount())
})

test("a modified Enter in the search runs the command when the shortcut for it can't run in a field", async () => {
  const copy = vi.fn()
  const submit = vi.fn()
  function Page() {
    useShortcut("mod+enter", submit, { allowInInput: false })
    return (
      <Command aria-label="Commands">
        <CommandInput aria-label="Search" />
        <CommandList>
          <CommandItem value="copy" onSelect={copy}>
            Copy
          </CommandItem>
        </CommandList>
      </Command>
    )
  }
  const root = createRoot(
    document.body.appendChild(document.createElement("div"))
  )
  act(() => root.render(<Page />))
  const input = document.querySelector<HTMLInputElement>("input")!
  await act(async () => {
    input.focus()
    await new Promise((done) => setTimeout(done))
  })
  act(
    () =>
      void input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        })
      )
  )
  expect(submit).not.toHaveBeenCalled()
  expect(copy).toHaveBeenCalledTimes(1)
  act(() => root.unmount())
})
