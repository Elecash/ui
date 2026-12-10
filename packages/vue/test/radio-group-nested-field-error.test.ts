// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { createApp, h, nextTick, type App } from "vue"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Radio,
  RadioGroup,
  RadioIndicator,
} from "../src"

const apps: App[] = []
afterEach(() => {
  apps.splice(0).forEach((app) => app.unmount())
  document.body.replaceChildren()
})

const settled = async () => {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve))
  await nextTick()
}

const plans = [
  { value: "hobby", label: "Hobby", description: "Free." },
  { value: "pro", label: "Pro", description: "Paid." },
]

async function submitEmpty(nested: boolean) {
  const el = document.body.appendChild(document.createElement("div"))
  const app = createApp(() =>
    h("form", { onSubmit: (event: Event) => event.preventDefault() }, [
      h(Field, null, () => [
        h(FieldLabel, null, () => "Plan"),
        h(RadioGroup, { name: "plan", required: true }, () =>
          plans.map((plan) =>
            nested
              ? h(Field, { key: plan.value }, () => [
                  h(Radio, { value: plan.value }, () => h(RadioIndicator)),
                  h(FieldLabel, null, () => plan.label),
                  h(FieldDescription, null, () => plan.description),
                ])
              : h("label", { key: plan.value }, [
                  h(Radio, { value: plan.value }, () => h(RadioIndicator)),
                  plan.label,
                ])
          )
        ),
        h(FieldError, null, () => "Choose a plan."),
      ]),
      h("button", { type: "submit" }, "Save"),
    ])
  )
  apps.push(app)
  app.mount(el)
  await settled()
  const form = el.querySelector("form")!
  form.requestSubmit(form.querySelector<HTMLButtonElement>('[type="submit"]'))
  await settled()
  const field = el.querySelector('[data-slot="field"]')!
  return {
    error: el.textContent?.includes("Choose a plan.") ?? false,
    invalid: field.hasAttribute("data-invalid"),
  }
}

test("a required group shows its field's error when nothing is chosen", async () => {
  expect(await submitEmpty(false)).toEqual({ error: true, invalid: true })
})

test("a required group shows its field's error when each radio sits in a field of its own", async () => {
  expect(await submitEmpty(true)).toEqual({ error: true, invalid: true })
})
