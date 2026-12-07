import { describe, expect, test } from "vitest"
import {
  alertDialog,
  type ConfirmEntry,
  createConfirm,
} from "../src/components/dialog/alert-dialog"
import { attachController } from "../src/foundation/kernel/controller"
import { press } from "../src/foundation/kernel/part"
import { createOverlays } from "../src/page/overlays/overlays"

describe("confirm with your own alert dialog", () => {
  function setup() {
    const confirm = createConfirm<{ name: string }>()
    const instance = alertDialog({ id: "a", controller: confirm.controller })
    attachController(confirm.controller, instance.api)
    return { confirm, instance }
  }

  test("a question asked while another is open waits for it, and gets its own answer", async () => {
    const { confirm, instance } = setup()
    const first = confirm({ name: "Acme" })
    const second = confirm({ name: "Globex" })
    expect(instance.get()).toMatchObject({
      open: true,
      payload: { name: "Acme" },
    })
    press(instance.part("close"))?.()
    expect(await first).toBe(false)
    await expect.poll(() => instance.get().open).toBe(true)
    expect(instance.get()).toMatchObject({ payload: { name: "Globex" } })
    press(instance.part("close", { value: "confirm" }))?.()
    expect(await second).toBe(true)
  })

  test("an idle alert dialog opens at once", async () => {
    const { confirm, instance } = setup()
    const first = confirm({ name: "Acme" })
    press(instance.part("close", { value: "confirm" }))?.()
    expect(await first).toBe(true)
    const second = confirm({ name: "Globex" })
    expect(instance.get()).toMatchObject({
      open: true,
      payload: { name: "Globex" },
    })
    press(instance.part("close"))?.()
    expect(await second).toBe(false)
  })
})

describe("confirm with a signal", () => {
  function setup() {
    const confirm = createConfirm<{ name: string }>()
    const instance = alertDialog({ id: "a", controller: confirm.controller })
    attachController(confirm.controller, instance.api)
    return { confirm, instance }
  }

  test("an abort closes the open question and resolves false", async () => {
    const { confirm, instance } = setup()
    const stop = new AbortController()
    const answer = confirm({ name: "Acme" }, { signal: stop.signal })
    expect(instance.get().open).toBe(true)
    stop.abort()
    expect(await answer).toBe(false)
    expect(instance.get().open).toBe(false)
  })

  test("a waiting question that aborts resolves false at once, and the next one is asked", async () => {
    const { confirm, instance } = setup()
    const first = confirm({ name: "Acme" })
    const stop = new AbortController()
    const second = confirm({ name: "Globex" }, { signal: stop.signal })
    const third = confirm({ name: "Initech" })
    stop.abort()
    expect(await second).toBe(false)
    press(instance.part("close"))?.()
    expect(await first).toBe(false)
    await expect.poll(() => instance.get().open).toBe(true)
    expect(instance.get()).toMatchObject({ payload: { name: "Initech" } })
    press(instance.part("close", { value: "confirm" }))?.()
    expect(await third).toBe(true)
  })

  test("an abort after the answer leaves the answer and the next question alone", async () => {
    const { confirm, instance } = setup()
    const stop = new AbortController()
    const first = confirm({ name: "Acme" }, { signal: stop.signal })
    press(instance.part("close", { value: "confirm" }))?.()
    expect(await first).toBe(true)
    const second = confirm({ name: "Globex" })
    expect(instance.get()).toMatchObject({
      open: true,
      payload: { name: "Globex" },
    })
    stop.abort()
    expect(await first).toBe(true)
    expect(instance.get()).toMatchObject({
      open: true,
      payload: { name: "Globex" },
    })
    press(instance.part("close"))?.()
    expect(await second).toBe(false)
  })

  test("an already aborted signal never asks", async () => {
    const { confirm, instance } = setup()
    expect(
      await confirm({ name: "Acme" }, { signal: AbortSignal.abort() })
    ).toBe(false)
    expect(instance.get().open).toBe(false)
  })

  test("with no host, an abort takes the question off the overlays and resolves false", async () => {
    const overlays = createOverlays()
    const confirm = createConfirm({ overlays })
    const stop = new AbortController()
    const answer = confirm({ title: "Delete it?" }, { signal: stop.signal })
    await expect.poll(() => overlays.entries()).toHaveLength(1)
    stop.abort()
    expect(await answer).toBe(false)
    expect(overlays.entries()).toHaveLength(0)
  })
  test("an abort closes the question a host opened", async () => {
    const overlays = createOverlays()
    const confirm = createConfirm({ overlays })
    overlays.attachHost()
    const stop = new AbortController()
    const answer = confirm({ title: "Delete it?" }, { signal: stop.signal })
    await expect.poll(() => overlays.entries()).toHaveLength(1)
    const entry = overlays.entries()[0].data as ConfirmEntry
    const instance = alertDialog({ id: "a", controller: entry.controller })
    attachController(entry.controller, instance.api)
    entry.open()
    expect(instance.get().open).toBe(true)
    stop.abort()
    expect(await answer).toBe(false)
    expect(instance.get().open).toBe(false)
  })
  test("a question a host gave up before opening, aborted later, leaves the next question to the host", async () => {
    const overlays = createOverlays()
    const confirm = createConfirm({ overlays })
    overlays.attachHost()
    const stop = new AbortController()
    const first = confirm({ title: "Archive it?" }, { signal: stop.signal })
    await expect.poll(() => overlays.entries()).toHaveLength(1)
    ;(overlays.entries()[0].data as ConfirmEntry).done()
    expect(await first).toBe(false)
    const second = confirm({ title: "Delete it?" })
    await expect.poll(() => overlays.entries()).toHaveLength(1)
    const entry = overlays.entries()[0].data as ConfirmEntry
    const instance = alertDialog({ id: "a", controller: entry.controller })
    attachController(entry.controller, instance.api)
    entry.open()
    stop.abort()
    const third = confirm({ title: "Rename it?" })
    press(instance.part("close", { value: "confirm" }))?.()
    expect(await second).toBe(true)
    await expect.poll(() => overlays.entries()).toHaveLength(2)
    expect(instance.get().open).toBe(false)
    void third
  })
})
