// @vitest-environment jsdom
import { Component, signal } from "@angular/core"
import { describe, expect, test } from "vitest"
import { Field, FieldLabel } from "../src/field"
import {
  createTriggerMenuController,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  type TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
  type TriggerDefinition,
  type TriggerMenuSelect,
} from "../src/trigger-menu"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [
    Field,
    FieldLabel,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuInput,
    TriggerMenuList,
  ],
  template: `
    <div uiField>
      <label uiFieldLabel>Message</label>
      <ng-container
        uiTriggerMenu
        [triggers]="triggers"
        [controller]="controller"
        [(open)]="open"
        (itemSelect)="chosen.set($event)"
      >
        <textarea uiTriggerMenuInput></textarea>
        <div *uiTriggerMenuContent id="content">
          <div uiTriggerMenuList id="list"></div>
          <div uiTriggerMenuEmpty id="empty">Nobody by that name</div>
        </div>
      </ng-container>
    </div>
  `,
})
class Page {
  readonly triggers: TriggerDefinition[] = [
    { char: "@", items: ["Ada", "Grace", { type: "separator" }, "Linus"] },
  ]
  readonly controller = createTriggerMenuController()
  readonly open = signal(false)
  readonly chosen = signal<TriggerMenuSelect<string> | undefined>(undefined)
}

@Component({
  selector: "test-virtual",
  imports: [
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuInput,
    TriggerMenuItem,
    TriggerMenuList,
  ],
  template: `
    <ng-container
      uiTriggerMenu
      [triggers]="triggers"
      [controller]="controller"
      (highlight)="highlighted.set($event)"
    >
      <textarea uiTriggerMenuInput aria-label="Message"></textarea>
      <div *uiTriggerMenuContent>
        <div uiTriggerMenuList>
          <div
            uiTriggerMenuItem
            id="row"
            value="item-40"
            label="Item 40"
            [index]="39"
          >
            Item 40
          </div>
        </div>
      </div>
    </ng-container>
  `,
})
class VirtualPage {
  readonly triggers: TriggerDefinition[] = [
    {
      char: "@",
      items: Array.from({ length: 50 }, (_, index) => ({
        value: `item-${index + 1}`,
        label: `Item ${index + 1}`,
      })),
    },
  ]
  readonly controller = createTriggerMenuController()
  readonly highlighted = signal<TriggerMenuHighlight | undefined>(undefined)
}

const type = (field: HTMLTextAreaElement, text: string) => {
  field.value = text
  field.setSelectionRange(text.length, text.length)
  field.dispatchEvent(new InputEvent("input", { bubbles: true, data: text }))
}
const key = (target: HTMLElement, name: string) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })
  )
const wait = () => new Promise((resolve) => setTimeout(resolve, 20))

describe("trigger menu", () => {
  test("its input is the field's control", async () => {
    const { host } = await mount(Page)
    const field = host.querySelector("textarea")!
    expect(field.getAttribute("aria-haspopup")).toBe("listbox")
    expect(host.querySelector("label")!.htmlFor).toBe(field.id)
    expect(document.querySelector("#content")).toBeNull()
  })

  // jsdom's events aren't trusted, so the controller types the trigger here.
  test("a trigger opens the list with its matches, and Enter emits the chosen one", async () => {
    const { host, instance, settle } = await mount(Page)
    const field = host.querySelector("textarea")!
    field.focus()
    void instance.controller.open()
    await wait()
    await settle()
    expect(instance.open()).toBe(true)
    const options = () =>
      [...document.querySelectorAll<HTMLElement>("[role=option]")].map(
        (option) => option.textContent?.trim()
      )
    expect(options()).toEqual(["Ada", "Grace", "Linus"])
    expect(
      document.querySelectorAll("#list [data-slot=trigger-menu-separator]")
    ).toHaveLength(1)
    type(field, "@gr")
    await wait()
    await settle()
    expect(options()).toEqual(["Grace"])
    key(field, "Enter")
    await wait()
    await settle()
    expect(instance.chosen()?.value).toBe("Grace")
    expect(instance.chosen()?.trigger).toBe("@")
    expect(field.value).toContain("Grace")
    expect(instance.open()).toBe(false)
  })

  test("(highlight) emits the item and its index, and an item's [index] places it in the whole list", async () => {
    const { host, instance, settle } = await mount(VirtualPage)
    const field = host.querySelector("textarea")!
    field.focus()
    void instance.controller.open()
    await wait()
    await settle()
    expect(instance.highlighted()).toMatchObject({ value: "item-1", index: 0 })
    key(field, "ArrowUp")
    await settle()
    expect(instance.highlighted()).toMatchObject({
      value: "item-50",
      index: 49,
    })
    const row = document.querySelector("#row")!
    expect(row.getAttribute("aria-posinset")).toBe("40")
    expect(row.getAttribute("aria-setsize")).toBe("50")
  })
})
