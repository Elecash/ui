import { renderToString } from "@solidjs/web"
import { describe, expect, test } from "vitest"
import { Select, SelectTrigger } from "../src/select"
import { Toggle, ToggleGroup, ToggleIcon } from "../src/toggle"
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarInput,
  ToolbarLink,
  ToolbarSeparator,
} from "../src/toolbar"

// Runs with no DOM: any access to window or document during render throws.
describe("server rendering toggles and toolbars", () => {
  test("a toggle group renders one tab stop, on the pressed toggle", () => {
    const html = renderToString(() => (
      <ToggleGroup defaultValue={["c"]} aria-label="Alignment">
        <Toggle value="a">A</Toggle>
        <Toggle value="b">B</Toggle>
        <Toggle value="c">C</Toggle>
      </ToggleGroup>
    ))
    expect(typeof window).toBe("undefined")
    expect(html).toContain('role="group"')
    expect(html.match(/tabindex="0"/g)).toHaveLength(1)
    expect(html).toMatch(/aria-pressed="true"[^>]*>C/)
  })

  test("a toggle renders as a button that isn't a submit, with its icon hidden from screen readers", () => {
    const html = renderToString(() => (
      <Toggle defaultPressed aria-label="Bold">
        <ToggleIcon>B</ToggleIcon>
      </Toggle>
    ))
    expect(html).toMatch(/<button[^>]*type="button"[^>]*aria-pressed="true"/)
    expect(html).toMatch(/<span[^>]*aria-hidden="true"[^>]*>B</)
  })

  test("a toolbar renders one tab stop, on its first item, and its toggles join it", () => {
    const html = renderToString(() => (
      <Toolbar aria-label="Formatting">
        <ToggleGroup defaultValue={["bold"]} aria-label="Style" multiple>
          <Toggle value="bold">Bold</Toggle>
          <Toggle value="italic">Italic</Toggle>
        </ToggleGroup>
        <ToolbarSeparator />
        <ToolbarGroup aria-label="History" disabled>
          <ToolbarButton>Undo</ToolbarButton>
        </ToolbarGroup>
        <ToolbarInput aria-label="Comment" />
        <ToolbarLink href="#help">Help</ToolbarLink>
      </Toolbar>
    ))
    expect(html).toContain('role="toolbar"')
    expect(html.match(/tabindex="0"/g)).toHaveLength(1)
    expect(html).toMatch(/tabindex="0"[^>]*>Bold/)
    expect(html).toMatch(/role="separator"[^>]*aria-orientation="vertical"/)
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Undo/)
    expect(html).toMatch(/<a[^>]*tabindex="-1"[^>]*href="#help"/)
  })

  test.each(["buttons", "toggles"])(
    "a toolbar that starts with a group of %s puts its tab stop on the group's first item",
    (items) => {
      const Item = items === "buttons" ? ToolbarButton : Toggle
      const html = renderToString(() => (
        <Toolbar aria-label="Edit">
          <ToolbarGroup aria-label="History">
            <Item>Undo</Item>
            <Item>Redo</Item>
          </ToolbarGroup>
          <ToolbarButton>Share</ToolbarButton>
        </Toolbar>
      ))
      expect(html.match(/tabindex="0"/g)).toHaveLength(1)
      expect(html).toMatch(/tabindex="0"[^>]*>Undo/)
    }
  )

  test("a toolbar puts its tab stop on a first button that renders another element", () => {
    const html = renderToString(() => (
      <Toolbar aria-label="Format">
        <ToolbarButton render={(props) => <a {...props} />}>Bold</ToolbarButton>
        <ToolbarButton>Italic</ToolbarButton>
      </Toolbar>
    ))
    expect(html.match(/tabindex="0"/g)).toHaveLength(1)
    expect(html).toMatch(/<a[^>]*tabindex="0"[^>]*>Bold/)
  })

  test("a toolbar puts its tab stop on a first button that renders a select trigger", () => {
    const html = renderToString(() => (
      <Toolbar aria-label="Format">
        <Select placeholder="Font">
          <ToolbarButton render={(props) => <SelectTrigger {...props} />} />
        </Select>
        <Toggle>Bold</Toggle>
      </Toolbar>
    ))
    const stops = html.match(/<[^>]*tabindex="0"[^>]*>/g)
    expect(stops).toHaveLength(1)
    expect(stops?.[0]).toContain('role="combobox"')
  })

  // A known gap: the button and the toggle claim the stop under their own
  // keys until they bind, and the element keeps the toggle's tab index.
  test.fails(
    "a toolbar puts its tab stop on a first button that renders a toggle",
    () => {
      const html = renderToString(() => (
        <Toolbar aria-label="Format">
          <ToolbarButton render={(props) => <Toggle {...props} />}>
            Bold
          </ToolbarButton>
          <ToolbarButton>Italic</ToolbarButton>
        </Toolbar>
      ))
      expect(html.match(/tabindex="0"/g)).toHaveLength(1)
      expect(html).toMatch(/tabindex="0"[^>]*>Bold/)
    }
  )
})
