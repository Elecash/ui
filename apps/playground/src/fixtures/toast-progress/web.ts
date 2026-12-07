import { createToaster } from "@ui-sdk/web"
import { toastProgressFixture as f } from "tests/fixtures/toast-progress.ts"

async function mount(root: HTMLElement) {
  const toast = createToaster()
  root.innerHTML = `
    <div class="fixture">
      <button>Before</button>
      <button>${f.show}</button>
      <button>${f.keep}</button>
      <button>${f.update}</button>
      <button>${f.bar}</button>
      <ui-toast-region class="toast-region">
        <template>
          <ui-toast class="toast">
            <ui-toast-title></ui-toast-title>
            <ui-toast-progress class="toast-progress"></ui-toast-progress>
          </ui-toast>
        </template>
      </ui-toast-region>
    </div>
  `
  await import("@ui-sdk/web/toast")
  root.querySelector("ui-toast-region")!.toaster = toast
  const region = root.querySelector("ui-toast-region")!
  const [, show, keep, update, bar] = root.querySelectorAll("button")
  show.addEventListener("click", () =>
    toast(f.title, { id: f.id, duration: f.duration })
  )
  keep.addEventListener("click", () => toast(f.kept, { duration: Infinity }))
  update.addEventListener("click", () =>
    toast.update(f.id, { title: f.updated })
  )
  // Takes the bar out of the template and of every toast, or puts it back.
  bar.addEventListener("click", () => {
    const template = region.querySelector("template")!
    const toasts = [
      template.content.querySelector("ui-toast")!,
      ...region.querySelectorAll("ui-toast"),
    ]
    for (const item of toasts) {
      const own = item.querySelector("ui-toast-progress")
      if (own) {
        own.remove()
      } else {
        const next = document.createElement("ui-toast-progress")
        next.className = "toast-progress"
        item.append(next)
      }
    }
  })
}

export { mount }
