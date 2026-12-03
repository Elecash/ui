// @vitest-environment jsdom
import { Component, type Type } from "@angular/core"
import { expect, test } from "vitest"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/menu"
import { Toggle } from "../src/toggle"
import { Toolbar, ToolbarButton } from "../src/toolbar"
import { mount } from "./mount"

const menu = [Menu, MenuContent, MenuItem, MenuTrigger]

@Component({
  selector: "test-root",
  imports: [...menu, Toolbar, ToolbarButton],
  template: `
    <div uiToolbar aria-label="Document">
      <div id="bold" uiToolbarButton>B</div>
      <ng-container uiMenu>
        <div id="share" uiMenuTrigger uiToolbarButton>Share</div>
        <div *uiMenuContent><div uiMenuItem value="email">Email</div></div>
      </ng-container>
      <div id="italic" uiToolbarButton>I</div>
    </div>
  `,
})
class DivTrigger {}

@Component({
  selector: "test-root",
  imports: [Toolbar, ToolbarButton, ...menu],
  template: `
    <div uiToolbar aria-label="Document">
      <span id="bold" uiToolbarButton>B</span>
      <ng-container uiMenu>
        <span id="share" uiMenuTrigger uiToolbarButton>Share</span>
        <div *uiMenuContent><div uiMenuItem value="email">Email</div></div>
      </ng-container>
      <span id="italic" uiToolbarButton>I</span>
    </div>
  `,
})
class SpanTrigger {}

@Component({
  selector: "test-root",
  imports: [...menu, Toolbar, ToolbarButton],
  template: `
    <div uiToolbar aria-label="Document">
      <button id="bold" uiToolbarButton>B</button>
      <ng-container uiMenu>
        <button id="share" uiMenuTrigger uiToolbarButton>Share</button>
        <div *uiMenuContent><div uiMenuItem value="email">Email</div></div>
      </ng-container>
      <button id="italic" uiToolbarButton>I</button>
    </div>
  `,
})
class ButtonTrigger {}

@Component({
  selector: "test-root",
  imports: [Toggle, Toolbar, ToolbarButton],
  template: `
    <div uiToolbar aria-label="Text style">
      <div id="bold" uiToggle uiToolbarButton>B</div>
      <div id="share" uiToggle uiToolbarButton>I</div>
      <div id="italic" uiToolbarButton>S</div>
    </div>
  `,
})
class DivToggleFirst {}

@Component({
  selector: "test-root",
  imports: [Toolbar, ToolbarButton, Toggle],
  template: `
    <div uiToolbar aria-label="Text style">
      <div id="bold" uiToolbarButton uiToggle>B</div>
      <div id="share" uiToolbarButton uiToggle>I</div>
      <div id="italic" uiToolbarButton>S</div>
    </div>
  `,
})
class DivToggleLast {}

const tabIndexes = () =>
  ["bold", "share", "italic"].map((id) =>
    document.getElementById(id)!.getAttribute("tabindex")
  )

const arrowRight = (id: string) =>
  document
    .getElementById(id)!
    .dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
    )

test.each<[string, Type<unknown>]>([
  ["a <div> menu trigger", DivTrigger],
  ["a <span> menu trigger", SpanTrigger],
  ["a <button> menu trigger", ButtonTrigger],
  ["a <div> toggle, toggle imported first", DivToggleFirst],
  ["a <div> toggle, toolbar imported first", DivToggleLast],
])(
  "a toolbar keeps one tab stop where %s is a toolbar button",
  async (_, component) => {
    const { settle } = await mount(component)
    await settle()
    expect(tabIndexes()).toEqual(["0", "-1", "-1"])
    document.getElementById("bold")!.focus()
    arrowRight("bold")
    await settle()
    expect(document.activeElement?.id).toBe("share")
    expect(tabIndexes()).toEqual(["-1", "0", "-1"])
    arrowRight("share")
    await settle()
    expect(document.activeElement?.id).toBe("italic")
    expect(tabIndexes()).toEqual(["-1", "-1", "0"])
  }
)
