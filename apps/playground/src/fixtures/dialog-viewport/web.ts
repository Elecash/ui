import {
  dialogViewportContentOptions,
  dialogViewportFixture,
  dialogViewportOptions,
  dialogViewportWrapped,
} from "tests/fixtures/dialog-viewport.ts"
import { recordOpenChange } from "../dialog/shared"

const { nested } = dialogViewportFixture

async function mount(root: HTMLElement) {
  const [before, after] = dialogViewportWrapped()
    ? ['<div class="dialog-center">', "</div>"]
    : ["", ""]
  root.innerHTML = `
    <div class="fixture">
      <button>Before</button>
      <ui-dialog id="dialog">
        <ui-dialog-trigger><button>${dialogViewportFixture.trigger}</button></ui-dialog-trigger>
        <ui-dialog-backdrop class="dialog-backdrop"></ui-dialog-backdrop>
        <ui-dialog-viewport class="dialog-viewport">
          ${before}<ui-dialog-content class="dialog-page">
            <ui-dialog-title class="title">${dialogViewportFixture.title}</ui-dialog-title>
            <p class="long">${dialogViewportFixture.long}</p>
            <ui-dialog id="nested">
              <ui-dialog-trigger><button>${nested.trigger}</button></ui-dialog-trigger>
              <ui-dialog-content class="dialog">
                <ui-dialog-title class="title">${nested.title}</ui-dialog-title>
                <ui-dialog-close><button>${nested.close}</button></ui-dialog-close>
              </ui-dialog-content>
            </ui-dialog>
            <ui-dialog-close><button>${dialogViewportFixture.close}</button></ui-dialog-close>
          </ui-dialog-content>${after}
        </ui-dialog-viewport>
      </ui-dialog>
      <button>After</button>
    </div>
  `
  const dialog = root.querySelector("#dialog")!
  const options = dialogViewportOptions()
  if (options.defaultOpen) {
    dialog.setAttribute("default-open", "")
  }
  if (options.modal !== undefined) {
    dialog.setAttribute("modal", String(options.modal))
  }
  if (options.closeOnOutsidePress === false) {
    dialog.setAttribute("close-on-outside-press", "false")
  }
  if (options.presentation) {
    dialog.setAttribute("presentation", options.presentation)
  }
  if (options.container) {
    dialog.setAttribute("container", `#${options.container.id}`)
  }
  if (dialogViewportContentOptions().keepMounted) {
    root.querySelector(".dialog-viewport")!.setAttribute("keep-mounted", "")
  }
  for (const name of ["dialog", "nested"]) {
    root.querySelector(`#${name}`)!.addEventListener("openchange", (event) => {
      const { value, reason } = (
        event as CustomEvent<{ value: boolean; reason: string }>
      ).detail
      recordOpenChange(name, value, { reason })
    })
  }
  await import("@ui-sdk/web/dialog")
}

export { mount }
