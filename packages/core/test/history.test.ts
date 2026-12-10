// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import {
  checkbox,
  type CheckedState,
} from "../src/components/checkbox/checkbox"
import { input } from "../src/components/input/input"
import { numberInput } from "../src/components/number-input/number-input"
import { tabs } from "../src/components/tabs/tabs"
import { withSource } from "../src/foundation/kernel/details"
import { attrs, bind } from "../src/foundation/kernel/part"
import { createAgent } from "../src/page/agent/agent"
import { createHistory } from "../src/page/history/history"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.innerHTML = ""
})

// A checked checkbox the agent checked, whose change callback refuses once `refusing` is set.
async function checkedByAgent() {
  const agent = createAgent()
  const history = createHistory(agent)
  let refusing = false
  const instance = checkbox({
    id: "digest",
    onCheckedChange: (_checked, details) => {
      if (refusing) {
        details.cancel()
      }
    },
  })
  const el = document.body.appendChild(document.createElement("button"))
  el.setAttribute("aria-label", "Weekly digest")
  cleanups.push(
    bind(instance.part("root"), el),
    () => instance.destroy(),
    history.destroy
  )
  const [{ ref }] = agent.snapshot()
  await agent.act({ steps: [{ ref, action: "setChecked", args: [true] }] })
  return { instance, history, refuse: () => (refusing = true) }
}

test("undo puts back what the agent changed", async () => {
  const { instance, history } = await checkedByAgent()
  expect(await history.undoSource("agent")).toEqual([])
  expect(instance.get().checked).toBe(false)
  expect(history.entries()[0].reverted).toBe(true)
})

test("an undo a change callback refuses is reported, and its entry stays applied", async () => {
  const { instance, history, refuse } = await checkedByAgent()
  refuse()
  expect(await history.undoSource("agent")).toEqual([
    expect.objectContaining({ key: "checked", value: false }),
  ])
  expect(instance.get().checked).toBe(true)
  expect(history.entries()[0].reverted).toBeUndefined()
})

test("a seek a change callback refuses is reported, and the position stays", async () => {
  const { instance, history, refuse } = await checkedByAgent()
  refuse()
  expect(await history.seek(0)).toEqual([
    expect.objectContaining({ key: "checked", value: false }),
  ])
  expect(instance.get().checked).toBe(true)
  expect(history.position()).toBe(1)
})

test("an undo a controlled owner doesn't take is reported, and its entry stays applied", async () => {
  const agent = createAgent()
  const history = createHistory(agent)
  let accepting = true
  const options = {
    id: "digest",
    checked: false as CheckedState,
    onCheckedChange: (checked: CheckedState) => {
      if (accepting) {
        instance.setOptions({ ...options, checked })
      }
    },
  }
  const instance = checkbox(options)
  const el = document.body.appendChild(document.createElement("button"))
  el.setAttribute("aria-label", "Weekly digest")
  cleanups.push(
    bind(instance.part("root"), el),
    () => instance.destroy(),
    history.destroy
  )
  const [{ ref }] = agent.snapshot()
  await agent.act({ steps: [{ ref, action: "setChecked", args: [true] }] })
  expect(instance.get().checked).toBe(true)
  accepting = false
  expect(await history.undoSource("agent")).toEqual([
    expect.objectContaining({ key: "checked", value: false }),
  ])
  expect(instance.get().checked).toBe(true)
  expect(history.entries()[0].reverted).toBeUndefined()
})

function deferred() {
  let resolve = () => {}
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

test("a replaced act method is rejected before restoring can bypass its guard", () => {
  const agent = createAgent()
  expect(() =>
    createHistory({ ...agent, act: (input) => agent.act(input) })
  ).toThrow(
    "createHistory requires an agent with the original act method returned by createAgent."
  )
})

for (const operation of ["undo", "seek"] as const) {
  test.each(["same control", "another control", "no edit"])(
    `${operation} preserves a human edit to %s while permission is pending`,
    async (target) => {
      let waiting = false
      const started = deferred()
      const release = deferred()
      const agent = createAgent({
        allow: async () => {
          if (waiting) {
            started.resolve()
            await release.promise
          }
          return true
        },
      })
      const history = createHistory(agent, { coalesce: false })
      const first = input({ id: "first", defaultValue: "initial" })
      const second = input({ id: "second", defaultValue: "untouched" })
      for (const [instance, label] of [
        [first, "First"],
        [second, "Second"],
      ] as const) {
        const element = document.body.appendChild(
          document.createElement("input")
        )
        element.value = instance.get().value
        element.setAttribute("aria-label", label)
        cleanups.push(bind(instance.part("root"), element), () =>
          instance.destroy()
        )
      }
      cleanups.push(history.destroy, release.resolve)
      expect(
        (
          await agent.act({
            steps: [{ ref: "First", action: "setValue", args: ["agent"] }],
          })
        ).ok
      ).toBe(true)
      waiting = true
      const work =
        operation === "undo" ? history.undoSource("agent") : history.seek(0)
      await started.promise
      if (target !== "no edit") {
        const edited = target === "same control" ? first : second
        withSource("keyboard", () =>
          edited.api.setValue("human", { reason: "input-change" })
        )
        expect(edited.get().value).toBe("human")
      }
      release.resolve()
      const failed = await work
      expect(first.get().value).toBe(
        target === "same control" ? "human" : "initial"
      )
      expect(second.get().value).toBe(
        target === "another control" ? "human" : "untouched"
      )
      expect(failed).toHaveLength(target === "same control" ? 1 : 0)
      if (target === "same control" && operation === "undo") {
        expect(history.entries()[0].reverted).toBeUndefined()
      }
      if (target !== "no edit") {
        expect(history.entries()).toContainEqual(
          expect.objectContaining({ source: "keyboard", value: "human" })
        )
      }
      expect(
        (
          await agent.act({
            steps: [{ ref: "First", action: "setValue", args: ["later"] }],
          })
        ).ok
      ).toBe(true)
      expect(first.get().value).toBe("later")
    }
  )

  test.each([false, true])(
    `${operation} acknowledges decimal restoration with refusal %s`,
    async (refusing) => {
      let refuse = false
      const instance = numberInput({
        id: "precision",
        defaultValue: 0.121,
        step: 0.001,
        onValueChange: (_value, details) => {
          if (refuse) {
            details.cancel()
          }
        },
      })
      const element = document.body.appendChild(document.createElement("div"))
      element.setAttribute("aria-label", "Precision")
      const agent = createAgent()
      const history = createHistory(agent, { coalesce: false })
      cleanups.push(
        bind(instance.part("root"), element),
        () => instance.destroy(),
        history.destroy
      )
      expect(
        (
          await agent.act({
            steps: [{ ref: "Precision", action: "setValue", args: [0.124] }],
          })
        ).ok
      ).toBe(true)
      expect(instance.get().value).toBe(0.124)
      refuse = refusing
      const failed =
        operation === "undo"
          ? await history.undoSource("agent")
          : await history.seek(0)
      expect(instance.get().value).toBe(refusing ? 0.124 : 0.121)
      expect(failed).toHaveLength(refusing ? 1 : 0)
      if (operation === "undo") {
        expect(!!history.entries()[0].reverted).toBe(!refusing)
      } else {
        expect(history.position()).toBe(refusing ? 1 : 0)
      }
    }
  )
}

// An agent-checked checkbox that records the source of every change it hears.
async function sourcesOfCheckbox() {
  const agent = createAgent()
  const history = createHistory(agent)
  const reported: string[] = []
  const heard: string[] = []
  const instance = checkbox({
    id: "digest",
    onCheckedChange: (_checked, details) => reported.push(details.source),
  })
  const el = document.body.appendChild(document.createElement("button"))
  el.setAttribute("aria-label", "Weekly digest")
  const stop = agent.subscribe((change) => heard.push(change.source))
  cleanups.push(
    bind(instance.part("root"), el),
    () => instance.destroy(),
    stop,
    history.destroy
  )
  await agent.act({
    steps: [{ ref: "Weekly digest", action: "setChecked", args: [true] }],
  })
  reported.length = 0
  heard.length = 0
  return { instance, history, reported, heard }
}

test("a seek a person asks for reports that person's source, and isn't recorded", async () => {
  const { instance, history, reported, heard } = await sourcesOfCheckbox()
  expect(await withSource("keyboard", () => history.seek(0))).toEqual([])
  expect(instance.get().checked).toBe(false)
  expect(reported).toEqual(["keyboard"])
  expect(heard).toEqual(["keyboard"])
  expect(history.entries()).toHaveLength(1)
  expect(history.position()).toBe(0)
})

test("an undo called from code reports the source programmatic, not the agent", async () => {
  const { instance, history, reported, heard } = await sourcesOfCheckbox()
  expect(await history.undoSource("agent")).toEqual([])
  expect(instance.get().checked).toBe(false)
  expect(reported).toEqual(["programmatic"])
  expect(heard).toEqual(["programmatic"])
  expect(history.entries()).toHaveLength(1)
})

test("an undo an agent calls still reports the agent", async () => {
  const { history, reported } = await sourcesOfCheckbox()
  await withSource("agent", () => history.undoSource("agent"))
  expect(reported).toEqual(["agent"])
})

test("a restored value that commits reports the caller's source in its commit", async () => {
  const commits: string[] = []
  const instance = numberInput({
    id: "volume",
    defaultValue: 1,
    onValueCommit: (_value, details) => commits.push(details.source),
  })
  const element = document.body.appendChild(document.createElement("div"))
  element.setAttribute("aria-label", "Volume")
  const agent = createAgent()
  const history = createHistory(agent)
  cleanups.push(
    bind(instance.part("root"), element),
    () => instance.destroy(),
    history.destroy
  )
  await agent.act({
    steps: [{ ref: "Volume", action: "setValue", args: [5] }],
  })
  commits.length = 0
  expect(await withSource("mouse", () => history.seek(0))).toEqual([])
  expect(instance.get().value).toBe(1)
  expect(commits).toEqual(["mouse"])
  expect(history.entries()).toHaveLength(1)
})

test("a seek during a person's uncommitted edit isn't recorded, and keeps the entries ahead", async () => {
  const instance = numberInput({ id: "seats", defaultValue: 1 })
  const element = document.body.appendChild(document.createElement("div"))
  element.setAttribute("aria-label", "Seats")
  const agent = createAgent()
  const history = createHistory(agent)
  cleanups.push(
    bind(instance.part("root"), element),
    () => instance.destroy(),
    history.destroy
  )
  for (const value of [5, 7]) {
    await agent.act({
      steps: [{ ref: "Seats", action: "setValue", args: [value] }],
    })
  }
  expect(history.position()).toBe(2)
  withSource("keyboard", () =>
    instance.api.setValue(9, { reason: "input-change" })
  )
  expect(await withSource("mouse", () => history.seek(1))).toEqual([])
  expect(instance.get().value).toBe(5)
  expect(history.entries()).toHaveLength(2)
  expect(history.position()).toBe(1)
})

// Tabs whose Notifications panel holds a "Weekly digest" checkbox, mounted while it's selected.
function mountSettings(onSelect?: (value: string) => void) {
  const agent = createAgent()
  const history = createHistory(agent)
  const root = document.body.appendChild(document.createElement("div"))
  const list = root.appendChild(document.createElement("div"))
  list.setAttribute("aria-label", "Settings")
  let leave: (() => void) | undefined
  let digest: ReturnType<typeof checkbox> | undefined
  const show = (value: string) => {
    leave?.()
    const panel = root.appendChild(document.createElement("div"))
    const rendered = attrs(settings.part("panel", { value }))
    for (const key of ["id", "role", "aria-labelledby"]) {
      panel.setAttribute(key, String(rendered[key]))
    }
    const offs: (() => void)[] = []
    if (value === "notifications") {
      const instance = checkbox({ id: "digest", defaultChecked: true })
      const el = panel.appendChild(document.createElement("button"))
      el.setAttribute("aria-label", "Weekly digest")
      digest = instance
      offs.push(bind(instance.part("root"), el), () => instance.destroy())
    }
    leave = () => {
      offs.forEach((off) => off())
      panel.remove()
    }
  }
  const settings = tabs({
    id: "settings",
    defaultValue: "general",
    onValueChange: (value) => {
      show(value as string)
      onSelect?.(value as string)
    },
  })
  cleanups.push(
    ...["General", "Members", "Notifications"].map((text) => {
      const tab = list.appendChild(document.createElement("button"))
      tab.textContent = text
      const part = settings.part("tab", { value: text.toLowerCase() })
      const rendered = attrs(part)
      for (const key of ["id", "role", "aria-controls"]) {
        tab.setAttribute(key, String(rendered[key]))
      }
      return bind(part, tab)
    }),
    bind(settings.part("list"), list),
    bind(settings.part("root"), root),
    () => {
      leave?.()
      settings.destroy()
    },
    history.destroy
  )
  show("general")
  return { agent, history, settings, digest: () => digest?.get().checked }
}

const turnOffDigest = {
  steps: [{ ref: "Weekly digest", action: "setChecked", args: [false] }],
}

test("a step behind a closed tab records the tab it selects, not the tabs it looked behind", async () => {
  const { agent, history } = mountSettings()
  expect((await agent.act(turnOffDigest)).ok).toBe(true)
  expect(
    history.entries().map(({ key, previous, value }) => [key, previous, value])
  ).toEqual([
    ["value", "general", "notifications"],
    ["checked", true, false],
  ])
})

test("what a tab's change callback edits while the bridge looks behind it is recorded", async () => {
  const viewed = input({ id: "viewed", defaultValue: "general" })
  const el = document.body.appendChild(document.createElement("input"))
  el.setAttribute("aria-label", "Last viewed")
  cleanups.push(bind(viewed.part("root"), el), () => viewed.destroy())
  const { agent, history } = mountSettings((value) =>
    viewed.api.setValue(value)
  )
  expect((await agent.act(turnOffDigest)).ok).toBe(true)
  const of = (label: string) =>
    history
      .entries()
      .filter((entry) => entry.label === label)
      .map(({ value }) => value)
  expect(of("Settings")).toEqual(["notifications"])
  expect(of("Last viewed")).toEqual([
    "members",
    "general",
    "notifications",
    "general",
    "notifications",
  ])
})

test("seeking back over a step behind a tab puts the control back before the tab", async () => {
  const { agent, settings, history, digest } = mountSettings()
  expect((await agent.act(turnOffDigest)).ok).toBe(true)
  expect(await history.seek(0)).toEqual([])
  expect(settings.get().value).toBe("general")
  expect(await history.seek(history.entries().length)).toEqual([])
  expect(settings.get().value).toBe("notifications")
  expect(digest()).toBe(false)
})

test("undoing a step behind a tab puts the control back before the tab", async () => {
  const { agent, settings, history } = mountSettings()
  expect((await agent.act(turnOffDigest)).ok).toBe(true)
  expect(await history.undoSource("agent")).toEqual([])
  expect(settings.get().value).toBe("general")
})
