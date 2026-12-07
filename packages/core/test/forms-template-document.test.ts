// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { associate } from "../src/foundation/forms/form"
import { watchValue } from "../src/foundation/forms/value"

const wait = () => new Promise((resolve) => setTimeout(resolve))

afterEach(() => {
  document.body.replaceChildren()
})

// Bound while still in a template's inert document, then put in the page, as
// a renderer that clones from a template does.
function fromTemplate() {
  const template = document.createElement("template")
  template.innerHTML = `<input name="name" />`
  const input = template.content.firstElementChild as HTMLInputElement
  const form = document.body.appendChild(document.createElement("form"))
  return { input, form }
}

test("a text control bound in a template hears a reset of its form once it's in the page", async () => {
  const { input, form } = fromTemplate()
  const heard: string[] = []
  const stop = watchValue(input, (source) => heard.push(source))
  form.append(input)
  form.reset()
  await wait()
  expect(heard).toContain("reset")
  stop()
  heard.length = 0
  form.reset()
  await wait()
  expect(heard).toEqual([])
})

test("a hidden input bound in a template hears a reset of its form once it's in the page", async () => {
  const { input, form } = fromTemplate()
  let resets = 0
  const stop = associate(input, {
    reset: () => resets++,
    disabled: () => {},
    focus: () => {},
    write: () => {},
    subscribe: () => () => {},
  })
  form.append(input)
  form.reset()
  await wait()
  expect(resets).toBe(1)
  stop()
  form.reset()
  await wait()
  expect(resets).toBe(1)
})
