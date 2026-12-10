import { toggleGroup } from "@ui-sdk/core/toggle"
import { renderToString } from "@solidjs/web"
import { expect, test } from "vitest"
import { PartAttributesProvider } from "../src/primitive"
import { Toggle, ToggleGroup } from "../src/toggle"
import { Toolbar, ToolbarInput } from "../src/toolbar"

test("the parts inside a provider claim a toolbar's tab stop before the ones after it", () => {
  const html = renderToString(() => (
    <Toolbar aria-label="Formatting">
      <PartAttributesProvider
        primitive={toggleGroup}
        attributes={(slot, props) => ({ ...props, class: `themed-${slot}` })}
      >
        <ToggleGroup defaultValue={["bold"]} aria-label="Style" multiple>
          <Toggle value="bold">Bold</Toggle>
          <Toggle value="italic">Italic</Toggle>
        </ToggleGroup>
      </PartAttributesProvider>
      <ToolbarInput aria-label="Comment" />
    </Toolbar>
  ))
  expect(html).toContain('class="themed-group"')
  expect(html.match(/tabindex="0"/g)).toHaveLength(1)
  expect(html).toMatch(/tabindex="0"[^>]*>Bold/)
})
