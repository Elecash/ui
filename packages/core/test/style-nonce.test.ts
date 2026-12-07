// @vitest-environment jsdom
import { expect, test } from "vitest"
import { writeStyle } from "../src/foundation/platform/style"

const rule = "a { color: red }"

function addTag(doc: Document) {
  const meta = doc.createElement("meta")
  meta.setAttribute("property", "csp-nonce")
  meta.setAttribute("nonce", "late")
  doc.head.prepend(meta)
}

test("a style takes the nonce of a tag written after an earlier style", () => {
  const doc = document.implementation.createHTMLDocument()
  writeStyle(doc, "ui-sdk-test-before", rule)
  addTag(doc)
  writeStyle(doc, "ui-sdk-test-after", rule)
  const nonceOf = (id: string) =>
    (doc.getElementById(id) as HTMLStyleElement).nonce
  expect(nonceOf("ui-sdk-test-before")).toBe("")
  expect(nonceOf("ui-sdk-test-after")).toBe("late")
})

test("a style written again after a late tag takes its nonce in place", () => {
  const doc = document.implementation.createHTMLDocument()
  writeStyle(doc, "ui-sdk-test-first", rule)
  writeStyle(doc, "ui-sdk-test", rule)
  addTag(doc)
  writeStyle(doc, "ui-sdk-test", rule)
  const styles =
    doc.head.querySelectorAll<HTMLStyleElement>("style#ui-sdk-test")
  expect(styles).toHaveLength(1)
  expect(styles[0].nonce).toBe("late")
  expect(styles[0].textContent).toBe(rule)
  expect(styles[0].previousElementSibling?.id).toBe("ui-sdk-test-first")
})
