// @vitest-environment node
import { Component } from "@angular/core"
import { describe, expect, test } from "vitest"
import { Dialog, DialogContent, DialogTitle } from "../src/dialog"
import { Drawer, DrawerContent, DrawerTitle } from "../src/drawer"
import { Popover, PopoverContent } from "../src/popover"
import { render } from "./render"

@Component({
  selector: "test-root",
  imports: [Drawer, DrawerContent, DrawerTitle],
  template: `
    <ng-container uiDrawer side="right" defaultOpen>
      <div *uiDrawerContent class="content">
        <h2 uiDrawerTitle>Settings</h2>
      </div>
    </ng-container>
  `,
})
class OpenDrawer {}

@Component({
  selector: "test-root",
  imports: [Drawer, DrawerContent, DrawerTitle],
  template: `
    <ng-container uiDrawer side="right">
      <div *uiDrawerContent="{ keepMounted: true }" class="content">
        <h2 uiDrawerTitle>Settings</h2>
      </div>
    </ng-container>
  `,
})
class KeptDrawer {}

@Component({
  selector: "test-root",
  imports: [Dialog, DialogContent, DialogTitle],
  template: `
    <ng-container uiDialog presentation="sheet" defaultOpen>
      <div *uiDialogContent class="content"><h2 uiDialogTitle>Profile</h2></div>
    </ng-container>
  `,
})
class SheetDialog {}

@Component({
  selector: "test-root",
  imports: [Dialog, DialogContent, DialogTitle],
  template: `
    <ng-container uiDialog defaultOpen>
      <div *uiDialogContent class="content"><h2 uiDialogTitle>Profile</h2></div>
    </ng-container>
  `,
})
class PlainDialog {}

@Component({
  selector: "test-root",
  imports: [Popover, PopoverContent],
  template: `
    <ng-container uiPopover presentation="sheet" defaultOpen>
      <div *uiPopoverContent class="content">Filters</div>
    </ng-container>
  `,
})
class SheetPopover {}

const viewportAround = (html: string, slot: string) =>
  html.match(
    new RegExp(`<div[^>]*data-slot="${slot}"[^>]*>\\s*<div[^>]*class="content"`)
  )?.[0] ?? ""

describe("server rendering a popup's viewport", () => {
  test("an open drawer renders inside its viewport", async () => {
    const around = viewportAround(await render(OpenDrawer), "drawer-viewport")
    expect(around).toContain('data-side="right"')
    expect(around).toContain('data-open=""')
  })

  test("a closed drawer kept in the page renders inside its hidden viewport", async () => {
    const around = viewportAround(await render(KeptDrawer), "drawer-viewport")
    expect(around).toMatch(/data-slot="drawer-viewport"[^>]*hidden=""/)
    expect(around).toMatch(/class="content"/)
  })

  test("a dialog presented as a sheet renders inside its viewport", async () => {
    expect(
      viewportAround(await render(SheetDialog), "dialog-viewport")
    ).not.toBe("")
  })

  test("a popover presented as a sheet renders inside its viewport", async () => {
    expect(
      viewportAround(await render(SheetPopover), "popover-viewport")
    ).not.toBe("")
  })

  test("a dialog presented as a dialog has no viewport", async () => {
    expect(await render(PlainDialog)).not.toContain("viewport")
  })
})
