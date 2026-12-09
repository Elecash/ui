// @vitest-environment jsdom
import { expect, test } from "vitest"
import { createApp, h, nextTick } from "vue"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselViewport,
} from "../src/carousel"
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
} from "../src/color-picker"
import { Combobox, ComboboxInput, ComboboxLabel } from "../src/combobox"
import { Field, FieldLabel } from "../src/field"

test("a field's label names a combobox input over the combobox's own label", async () => {
  const root = document.createElement("div")
  document.body.append(root)
  const app = createApp(() =>
    h(Field, null, () => [
      h(FieldLabel, null, () => "Fruit"),
      h(Combobox, null, () => [
        h(ComboboxLabel, null, () => "Pick one"),
        h(ComboboxInput),
      ]),
    ])
  )
  app.mount(root)
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 20))
  const label = root.querySelector('[data-slot="field-label"]')!
  expect(root.querySelector("input")!.getAttribute("aria-labelledby")).toBe(
    label.id
  )
  app.unmount()
  root.remove()
})

test("a combobox input inside a labelled field keeps the label reference passed to it", async () => {
  const root = document.createElement("div")
  document.body.append(root)
  const app = createApp(() =>
    h(Field, null, () => [
      h(FieldLabel, null, () => "Fruit"),
      h(Combobox, null, () => [
        h(ComboboxLabel, null, () => "Pick one"),
        h(ComboboxInput, { "aria-labelledby": "mine" }),
      ]),
    ])
  )
  app.mount(root)
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(root.querySelector("input")!.getAttribute("aria-labelledby")).toBe(
    "mine"
  )
  app.unmount()
  root.remove()
})

test("a carousel and its slides keep the role description passed to them, like a translated one", async () => {
  const root = document.createElement("div")
  document.body.append(root)
  const app = createApp(() =>
    h(
      Carousel,
      { "aria-label": "Photos", "aria-roledescription": "carrousel" },
      () =>
        h(CarouselViewport, null, () =>
          h(CarouselContent, null, () => [
            h(
              CarouselItem,
              { "aria-roledescription": "diapositive" },
              () => "A"
            ),
            h(CarouselItem, null, () => "B"),
          ])
        )
    )
  )
  app.mount(root)
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 20))
  const [own, made] = root.querySelectorAll('[data-slot="carousel-item"]')
  expect(
    root
      .querySelector('[data-slot="carousel"]')!
      .getAttribute("aria-roledescription")
  ).toBe("carrousel")
  expect(own!.getAttribute("aria-roledescription")).toBe("diapositive")
  expect(made!.getAttribute("aria-roledescription")).toBe("slide")
  app.unmount()
  root.remove()
})

test("a color area's thumb keeps the value text passed to it, like a translated one", async () => {
  const root = document.createElement("div")
  document.body.append(root)
  const app = createApp(() =>
    h(ColorPicker, { defaultValue: "#ff0000" }, () =>
      h(ColorPickerArea, null, () =>
        h(ColorPickerAreaThumb, {
          "aria-label": "Saturation et luminosité",
          "aria-valuetext": "Saturation 100 %, luminosité 100 %",
        })
      )
    )
  )
  app.mount(root)
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 20))
  const thumb = root.querySelector('[data-slot="color-picker-area-thumb"]')!
  expect(thumb.getAttribute("aria-valuetext")).toBe(
    "Saturation 100 %, luminosité 100 %"
  )
  app.unmount()
  root.remove()
})
