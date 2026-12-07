import { expect, test } from "vitest"
import { autocomplete } from "../src/components/autocomplete/autocomplete"
import { combobox } from "../src/components/combobox/combobox"
import { popover } from "../src/components/popover/popover"
import { select } from "../src/components/select/select"
import { tooltip } from "../src/components/tooltip/tooltip"
import { present } from "../src/foundation/kernel/part"
import type { PrimitiveInstance } from "../src/foundation/kernel/primitive-types"
import { comboboxArrow, selectArrow, tooltipArrow } from "../src/renderer"

const popups: Record<string, (options: object) => PrimitiveInstance> = {
  popover: (options: object) => popover({ id: "p", ...options }),
  select: (options: object) => {
    const instance = select({ id: "s", ...options })
    instance.use(selectArrow)
    return instance
  },
  combobox: (options: object) => {
    const instance = combobox({ id: "c", ...options })
    instance.use(comboboxArrow)
    return instance
  },
  autocomplete: (options: object) => autocomplete({ id: "a", ...options }),
}

test.each(Object.entries(popups))(
  "a %s shown as a sheet renders no arrow, which would point at nothing",
  (_, create) => {
    const placed = create({ defaultOpen: true })
    expect(present(placed.part("arrow"))).toBe(true)
    const sheet = create({ defaultOpen: true, presentation: "sheet" })
    expect(present(sheet.part("arrow"))).toBe(false)
  }
)

test("a tooltip, which never shows as a sheet, keeps its arrow", () => {
  const instance = tooltip({ id: "t", defaultOpen: true })
  instance.use(tooltipArrow)
  expect(present(instance.part("arrow"))).toBe(true)
})
