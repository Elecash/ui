import { expect, test } from "vitest"
import { dialog } from "../src/components/dialog/dialog"

const tap = {
  type: "pointerup",
  isTrusted: true,
  pointerType: "touch",
  width: 20,
  height: 20,
} as unknown as Event

const opener = (instance: ReturnType<typeof dialog>) =>
  (
    instance.api.internal as unknown as {
      popup: { opener: () => string }
    }
  ).popup.opener()

test("an open from code with a tap's event opens as a touch open", () => {
  const instance = dialog({ id: "d" })
  instance.api.open({ event: tap })
  expect(opener(instance)).toBe("touch")
})

test("an open from code without an event stays an open from code", () => {
  const instance = dialog({ id: "d" })
  instance.api.open()
  expect(opener(instance)).toBe("imperative")
})
