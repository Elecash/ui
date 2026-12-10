// @vitest-environment jsdom
import { Component } from "@angular/core"
import { dialog } from "@ui-sdk/core/dialog"
import { expect, test } from "vitest"
import {
  createDialogController,
  Dialog,
  DialogContent,
  DialogTrigger,
} from "../src/dialog"
import { providePartAttributes } from "../src/primitive"
import { mount } from "./mount"

test("a trigger made before any provider was loaded gets what its root is given", async () => {
  const controller = createDialogController()

  @Component({
    selector: "test-shell",
    imports: [DialogTrigger],
    template: `<button uiDialogTrigger [controller]="controller">Open</button>`,
  })
  class Shell {
    readonly controller = controller
  }
  const shell = await mount(Shell)

  @Component({
    selector: "test-themed",
    imports: [Dialog, DialogContent],
    providers: [
      providePartAttributes(dialog, (slot) => ({ class: `t-${slot}` })),
    ],
    template: `
      <ng-container uiDialog [controller]="controller">
        <div *uiDialogContent>Content</div>
      </ng-container>
    `,
  })
  class Themed {
    readonly controller = controller
  }
  await mount(Themed)
  await shell.settle()
  expect(shell.host.querySelector("button")!.className).toBe("t-trigger")
})
