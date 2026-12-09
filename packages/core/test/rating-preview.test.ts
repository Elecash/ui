// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { rating } from "../src/components/rating/rating"
import { mount } from "../src/testing"

const mounts: { unmount: () => void }[] = []
afterEach(() => {
  mounts.splice(0).forEach((mounted) => mounted.unmount())
  document.body.replaceChildren()
})

const stars = [1, 2, 3]
  .map(
    (index) => `<item index="${index}"><radio value="${index}"></radio></item>`
  )
  .join("")

async function hover(previewOnHover?: boolean) {
  const view = mount(
    rating,
    { max: 3, previewOnHover },
    `<root>${stars}</root>`
  )
  mounts.push(view)
  await view.settle()
  const radio = view.root.querySelectorAll('[role="radio"]')[1]!
  radio.dispatchEvent(
    Object.assign(new MouseEvent("pointermove", { bubbles: true }), {
      pointerType: "mouse",
    })
  )
  await view.settle()
  return view.state.highlighted
}

test("a pointer over a star previews its score", async () => {
  expect(await hover()).not.toBeNull()
})

test("previewOnHover: false leaves the stars showing the score", async () => {
  expect(await hover(false)).toBe(null)
})
