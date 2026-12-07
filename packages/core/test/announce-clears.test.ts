// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { announce } from "../src/foundation/platform/announce"

const region = (priority: "polite" | "assertive", doc = document) =>
  doc.querySelector(
    `[data-ui-sdk-announcer="${priority === "assertive" ? "assertive" : ""}"]`
  )!

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
})

test("the live region empties once its message had time to be read", () => {
  announce("Saved")
  vi.advanceTimersByTime(100)
  expect(region("polite").textContent).toBe("Saved")
  vi.advanceTimersByTime(6900)
  expect(region("polite").textContent).toBe("Saved")
  vi.advanceTimersByTime(100)
  expect(region("polite").textContent).toBe("")
})

test("a newer message stays its own seven seconds", () => {
  announce("Saved", { priority: "assertive" })
  vi.advanceTimersByTime(5000)
  announce("Sent", { priority: "assertive" })
  vi.advanceTimersByTime(100)
  expect(region("assertive").textContent).toBe("Sent")
  vi.advanceTimersByTime(6000)
  expect(region("assertive").textContent).toBe("Sent")
  vi.advanceTimersByTime(1000)
  expect(region("assertive").textContent).toBe("")
})

test("a message in another document leaves this one's to wait and empty", () => {
  const other = document.implementation.createHTMLDocument()
  announce("Saved")
  announce("Sent", { doc: other })
  vi.advanceTimersByTime(100)
  expect(region("polite").textContent).toBe("Saved")
  expect(region("polite", other).textContent).toBe("Sent")
  vi.advanceTimersByTime(3000)
  announce("Sent again", { doc: other })
  vi.advanceTimersByTime(4000)
  expect(region("polite").textContent).toBe("")
  expect(region("polite", other).textContent).toBe("Sent again")
})
