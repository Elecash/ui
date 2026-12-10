// @vitest-environment jsdom
import { Component, signal } from "@angular/core"
import { button } from "@ui-sdk/core/button"
import { dialog } from "@ui-sdk/core/dialog"
import { tabs } from "@ui-sdk/core/tabs"
import { expect, test } from "vitest"
import { Button } from "../src/button"
import {
  createDialogController,
  Dialog,
  DialogContent,
  DialogTrigger,
} from "../src/dialog"
import { providePartAttributes } from "../src/primitive"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs"
import { mount } from "./mount"

const theme: Record<string, string> = {
  root: "tabs",
  list: "tabs-list",
  tab: "tabs-tab",
  panel: "tabs-panel",
}

const size = signal("sm")

@Component({
  selector: "test-inner",
  imports: [Tabs, TabsList, TabsTab],
  providers: [providePartAttributes(tabs, () => ({ class: "inner" }))],
  template: `
    <div uiTabs defaultValue="two" id="inner">
      <div uiTabsList>
        <button uiTabsTab value="two">Two</button>
      </div>
    </div>
  `,
})
class Inner {}

@Component({
  selector: "test-root",
  imports: [Button, Inner, Tabs, TabsList, TabsPanel, TabsTab],
  providers: [
    providePartAttributes(tabs, (slot) => ({
      class: theme[slot],
      "data-size": size(),
    })),
    providePartAttributes(button, () => ({ class: "outer-button" })),
  ],
  template: `
    <div uiTabs defaultValue="one" id="outer">
      <div uiTabsList>
        <button uiTabsTab value="one" class="mine">One</button>
      </div>
      <div uiTabsPanel value="one"><button uiButton>Save</button></div>
    </div>
    <test-inner />
  `,
})
class Page {}

const outer = (host: HTMLElement, slot: string) =>
  host.querySelector(
    `#outer[data-slot="${slot}"], #outer [data-slot="${slot}"]`
  )!

test("every part of the primitive gets the attributes of its slot, the root too", async () => {
  const { host } = await mount(Page)
  expect(outer(host, "tabs").className).toBe("tabs")
  expect(outer(host, "tabs-list").className).toBe("tabs-list")
  expect(outer(host, "tabs-panel").className).toBe("tabs-panel")
})

test("its classes join the ones the author wrote on the element", async () => {
  const { host } = await mount(Page)
  expect([...outer(host, "tabs-tab").classList].sort()).toEqual([
    "mine",
    "tabs-tab",
  ])
})

test("the parts of another primitive get their own, and the nearest provider wins", async () => {
  const { host } = await mount(Page)
  expect(host.querySelector('[data-slot="button"]')!.className).toBe(
    "outer-button"
  )
  expect(host.querySelector('#inner [data-slot="tabs-list"]')!.className).toBe(
    "inner"
  )
})

test("a part updates when a signal the function reads changes", async () => {
  const { host, settle } = await mount(Page)
  const list = outer(host, "tabs-list")
  expect(list.getAttribute("data-size")).toBe("sm")
  size.set("lg")
  await settle()
  expect(list.getAttribute("data-size")).toBe("lg")
  size.set("sm")
})

@Component({
  selector: "test-outside",
  imports: [Dialog, DialogContent, DialogTrigger],
  providers: [
    providePartAttributes(dialog, (slot) => ({ class: `t-${slot}` })),
  ],
  template: `
    <button uiDialogTrigger [controller]="controller">Open</button>
    <ng-container uiDialog [controller]="controller">
      <div *uiDialogContent>Content</div>
    </ng-container>
  `,
})
class Outside {
  readonly controller = createDialogController()
}

test("a trigger outside its root gets the attributes its root was given", async () => {
  const { host } = await mount(Outside)
  expect(host.querySelector("button")!.className).toBe("t-trigger")
})

@Component({
  selector: "test-item",
  imports: [TabsTab],
  providers: [providePartAttributes(tabs, () => ({ class: "item" }))],
  template: `<button uiTabsTab value="one">One</button>`,
})
class Item {}

@Component({
  selector: "test-between",
  imports: [Item, Tabs, TabsList],
  providers: [providePartAttributes(tabs, () => ({ class: "around" }))],
  template: `
    <div uiTabs defaultValue="one">
      <div uiTabsList><test-item /></div>
    </div>
  `,
})
class Between {}

test("a provider between the root and a part wins over the one around the root", async () => {
  const { host } = await mount(Between)
  expect(host.querySelector('[data-slot="tabs-tab"]')!.className).toBe("item")
  expect(host.querySelector('[data-slot="tabs-list"]')!.className).toBe(
    "around"
  )
})
