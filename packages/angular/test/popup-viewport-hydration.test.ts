// @vitest-environment jsdom
import "@angular/compiler"
import {
  Component,
  provideZonelessChangeDetection,
  type Type,
} from "@angular/core"
import {
  bootstrapApplication,
  createApplication,
  provideClientHydration,
  type BootstrapContext,
} from "@angular/platform-browser"
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server"
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest"
import { Dialog, DialogContent } from "../src/dialog"
import { Drawer, DrawerContent } from "../src/drawer"
import "./mount"

@Component({
  selector: "test-root",
  imports: [Drawer, DrawerContent],
  template: `
    <ng-container uiDrawer side="right" defaultOpen>
      <div *uiDrawerContent><h2>Settings</h2></div>
      <p>After</p>
    </ng-container>
  `,
})
class OpenDrawer {}

@Component({
  selector: "test-root",
  imports: [Drawer, DrawerContent],
  template: `
    <ng-container uiDrawer side="right">
      <div *uiDrawerContent="{ keepMounted: true }"><h2>Settings</h2></div>
      <p>After</p>
    </ng-container>
  `,
})
class KeptDrawer {}

@Component({
  selector: "test-root",
  imports: [Dialog, DialogContent],
  template: `
    <ng-container uiDialog presentation="sheet" defaultOpen>
      <div *uiDialogContent><h2>Profile</h2></div>
      <p>After</p>
    </ng-container>
  `,
})
class SheetDialog {}

// jsdom has no Web Animations, which an open sheet with no backdrop dims through.
Element.prototype.animate ??= () =>
  ({ pause() {}, cancel() {} }) as unknown as Animation
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const hydration = [provideZonelessChangeDetection(), provideClientHydration()]

async function hydrate(component: Type<unknown>) {
  const html = await renderApplication(
    (context: BootstrapContext) =>
      bootstrapApplication(
        component,
        { providers: [provideServerRendering(), hydration] },
        context
      ),
    { document: "<test-root></test-root>", url: "/" }
  )
  document.body.innerHTML = html.slice(
    html.indexOf("<body>") + 6,
    html.lastIndexOf("</body>")
  )
  const logged: string[] = []
  const record = (...args: unknown[]) => logged.push(args.join(" "))
  vi.spyOn(console, "error").mockImplementation(record)
  vi.spyOn(console, "warn").mockImplementation(record)
  const served = {
    viewport: document.querySelector('[data-slot$="-viewport"]'),
    content: document.querySelector('[data-slot$="-content"]'),
    after: document.querySelector("p"),
  }
  const app = await createApplication({ providers: hydration })
  app.bootstrap(component, document.querySelector("test-root")!)
  await app.whenStable()
  onTestFinished(() => app.destroy())
  return { logged, served }
}

describe("hydrating a popup's viewport", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ""
  })

  test.each([
    ["an open drawer", OpenDrawer],
    ["a closed drawer kept in the page", KeptDrawer],
    ["a dialog presented as a sheet", SheetDialog],
  ])("%s keeps the server's viewport and content", async (_, component) => {
    const { logged, served } = await hydrate(component)
    expect(logged).toEqual([])
    expect(served.viewport).not.toBeNull()
    expect(document.querySelector('[data-slot$="-viewport"]')).toBe(
      served.viewport
    )
    expect(document.querySelectorAll('[data-slot$="-content"]')).toHaveLength(1)
    expect(served.content?.isConnected).toBe(true)
    expect(served.content?.parentElement).toBe(served.viewport)
    expect(document.querySelectorAll("p")).toHaveLength(1)
    expect(served.after?.isConnected).toBe(true)
  })
})
