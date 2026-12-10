// @vitest-environment jsdom
import { Component, input, signal } from "@angular/core"
import { describe, expect, test, vi } from "vitest"
import { Dialog, DialogContent, DialogTrigger } from "../src/dialog"
import { Drawer, DrawerContent, DrawerTrigger } from "../src/drawer"
import { Menu, MenuContent, MenuTrigger } from "../src/menu"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"
import { Select, SelectContent, SelectTrigger } from "../src/select"
import { mount } from "./mount"

// jsdom has no ResizeObserver, which a drawer's sheet watches.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

@Component({
  selector: "test-root",
  imports: [
    Popover,
    PopoverTrigger,
    PopoverContent,
    Dialog,
    DialogTrigger,
    DialogContent,
    Drawer,
    DrawerTrigger,
    DrawerContent,
    Menu,
    MenuTrigger,
    MenuContent,
    Select,
    SelectTrigger,
    SelectContent,
  ],
  template: `
    <ng-container uiPopover [(open)]="popover">
      <button uiPopoverTrigger id="popover-trigger">Open</button>
      <div
        *uiPopoverContent="{ finalFocus: handoff() ? 'none' : 'trigger' }"
        id="popover-content"
      >
        <button
          id="popover-handoff"
          (click)="handoff.set(true); popover.set(false)"
        >
          Hand off
        </button>
        <button id="popover-close" (click)="popover.set(false)">Close</button>
      </div>
    </ng-container>
    <ng-container uiDialog [(open)]="dialog">
      <button uiDialogTrigger id="dialog-trigger">Open</button>
      <div
        *uiDialogContent="{ finalFocus: handoff() ? 'none' : 'trigger' }"
        id="dialog-content"
      >
        <button
          id="dialog-handoff"
          (click)="handoff.set(true); dialog.set(false)"
        >
          Hand off
        </button>
        <button id="dialog-close" (click)="dialog.set(false)">Close</button>
      </div>
    </ng-container>
    <ng-container uiDrawer [(open)]="drawer">
      <button uiDrawerTrigger id="drawer-trigger">Open</button>
      <div
        *uiDrawerContent="{ finalFocus: handoff() ? 'none' : 'trigger' }"
        id="drawer-content"
      >
        <button
          id="drawer-handoff"
          (click)="handoff.set(true); drawer.set(false)"
        >
          Hand off
        </button>
        <button id="drawer-close" (click)="drawer.set(false)">Close</button>
      </div>
    </ng-container>
    <ng-container uiMenu [(open)]="menu">
      <button uiMenuTrigger id="menu-trigger">Open</button>
      <div
        *uiMenuContent="{ finalFocus: handoff() ? 'none' : 'trigger' }"
        id="menu-content"
      >
        <button id="menu-handoff" (click)="handoff.set(true); menu.set(false)">
          Hand off
        </button>
        <button id="menu-close" (click)="menu.set(false)">Close</button>
      </div>
    </ng-container>
    <ng-container uiSelect [(open)]="select">
      <button uiSelectTrigger id="select-trigger">Open</button>
      <div
        *uiSelectContent="{ finalFocus: handoff() ? 'none' : 'trigger' }"
        id="select-content"
      >
        <button
          id="select-handoff"
          (click)="handoff.set(true); select.set(false)"
        >
          Hand off
        </button>
        <button id="select-close" (click)="select.set(false)">Close</button>
      </div>
    </ng-container>
  `,
})
class Page {
  readonly handoff = signal(false)
  readonly popover = signal(false)
  readonly dialog = signal(false)
  readonly drawer = signal(false)
  readonly menu = signal(false)
  readonly select = signal(false)
}

@Component({
  selector: "test-content",
  imports: [PopoverContent],
  template: `
    <div *uiPopoverContent="{ finalFocus: finalFocus() }" id="wrapped-content">
      <ng-content />
    </div>
  `,
})
class WrappedContent {
  readonly finalFocus = input<"none" | "trigger">("trigger")
}

@Component({
  selector: "test-root",
  imports: [Popover, PopoverTrigger, WrappedContent],
  template: `
    <ng-container uiPopover [(open)]="open">
      <button uiPopoverTrigger id="wrapped-trigger">Open</button>
      <test-content [finalFocus]="handoff() ? 'none' : 'trigger'">
        <button
          id="wrapped-handoff"
          (click)="handoff.set(true); open.set(false)"
        >
          Next
        </button>
      </test-content>
    </ng-container>
  `,
})
class Wrapped {
  readonly handoff = signal(false)
  readonly open = signal(false)
}

const names = ["popover", "dialog", "drawer", "menu", "select"] as const

async function close(name: (typeof names)[number], button: string) {
  const { instance, settle } = await mount(Page)
  instance[name].set(true)
  await settle()
  // A drawer's content shows once its sheet's code has loaded.
  await vi.waitFor(() =>
    expect(
      document.querySelector<HTMLElement>(`#${name}-content`)?.hidden
    ).toBe(false)
  )
  const pressed = document.querySelector<HTMLElement>(`#${name}-${button}`)!
  pressed.focus()
  pressed.click()
  await settle()
  // A select keeps its closed list in the page, hidden, so its items can name the value.
  const closed = name === "select" ? ":not([hidden])" : ""
  expect(document.querySelector(`#${name}-content${closed}`)).toBeNull()
  return document.querySelector(`#${name}-trigger`)
}

describe("final focus", () => {
  test.each(names)("a %s returns focus to its trigger", async (name) => {
    const trigger = await close(name, "close")
    expect(document.activeElement).toBe(trigger)
  })

  test.each(names)(
    "a %s closes with the final focus set in the same change",
    async (name) => {
      const trigger = await close(name, "handoff")
      expect(document.activeElement).not.toBe(trigger)
    }
  )

  test("content in a component of your own closes with the final focus set in the same change", async () => {
    const { instance, settle } = await mount(Wrapped)
    instance.open.set(true)
    await settle()
    const next = document.querySelector<HTMLElement>("#wrapped-handoff")!
    next.focus()
    next.click()
    await settle()
    expect(document.querySelector("#wrapped-content")).toBeNull()
    expect(document.activeElement).not.toBe(
      document.querySelector("#wrapped-trigger")
    )
  })
})
