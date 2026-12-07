import "@ui-sdk/web/toast"
import { createToaster } from "@ui-sdk/web"

function mount(root: HTMLElement) {
  const toast = createToaster()
  root.innerHTML = `
    <button>Save Changes</button>
    <ui-toast-region>
      <template>
        <ui-toast>
          <ui-toast-title></ui-toast-title>
          <ui-toast-progress></ui-toast-progress>
        </ui-toast>
      </template>
    </ui-toast-region>
  `
  root.querySelector("ui-toast-region")!.toaster = toast
  root
    .querySelector("button")!
    .addEventListener("click", () => toast("Changes saved"))
  return () => {
    toast.dismiss()
  }
}

export { mount }
