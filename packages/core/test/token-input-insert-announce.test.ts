import { afterEach, expect, test } from "vitest"
import { setAnnouncer } from "../src/foundation/platform/announce"
import { tokenInput } from "../src/components/token-input/token-input"

afterEach(() => setAnnouncer(undefined))

const ada = { type: "mention", value: "ada", label: "@ada" }

test.each([
  ["a token", ada],
  ["a value holding a token", [ada, " "]],
])("inserting %s announces the token", (_, content) => {
  const heard: string[] = []
  setAnnouncer((text) => heard.push(text))
  const instance = tokenInput({
    id: "x",
    defaultValue: ["Hi "],
    getTokenDescription: () => "mention of Ada",
  })
  instance.api.insert(content, { at: "end" })
  expect(heard.at(-1)).toBe("Inserted mention of Ada @ada")
})
