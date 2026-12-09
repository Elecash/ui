// @vitest-environment jsdom
// A name or typing hint written on a part's element replaces the
// part's own, and the attributes its behavior reads stay the part's.
import { expect, test } from "vitest"
import { defineCalendarElements } from "../src/calendar"
import { defineCarouselElements } from "../src/carousel"
import { defineComboboxElements } from "../src/combobox"
import { defineFieldElements } from "../src/field"
import { definePopoverElements } from "../src/popover"

const wait = () => new Promise((resolve) => setTimeout(resolve, 10))

test("a calendar's Previous keeps the label written on its button, and Next gets its own", async () => {
  defineCalendarElements()
  document.body.innerHTML = `<ui-calendar month="2026-10"><ui-calendar-previous><button aria-label="Mois précédent">‹</button></ui-calendar-previous><ui-calendar-next><button>›</button></ui-calendar-next><ui-calendar-grid></ui-calendar-grid></ui-calendar>`
  await wait()
  const [previous, next] = document.querySelectorAll("button")
  expect(previous.getAttribute("aria-label")).toBe("Mois précédent")
  expect(next.getAttribute("aria-label")).toBe("Next month")
  next.click()
  await wait()
  expect(previous.getAttribute("aria-label")).toBe("Mois précédent")
})

test("a label written on a part's button after it upgrades stays", async () => {
  defineCalendarElements()
  document.body.innerHTML = `<ui-calendar month="2026-10"><ui-calendar-previous><button>‹</button></ui-calendar-previous><ui-calendar-next><button>›</button></ui-calendar-next><ui-calendar-grid></ui-calendar-grid></ui-calendar>`
  await wait()
  const [previous, next] = document.querySelectorAll("button")
  previous.setAttribute("aria-label", "Mois précédent")
  next.click()
  await wait()
  expect(previous.getAttribute("aria-label")).toBe("Mois précédent")
})

test("a part's own label comes back once the label written on its button is removed", async () => {
  defineCalendarElements()
  document.body.innerHTML = `<ui-calendar month="2026-10"><ui-calendar-previous><button aria-label="Mois précédent">‹</button></ui-calendar-previous><ui-calendar-next><button>›</button></ui-calendar-next><ui-calendar-grid></ui-calendar-grid></ui-calendar>`
  await wait()
  const [previous, next] = document.querySelectorAll("button")
  previous.removeAttribute("aria-label")
  next.click()
  await wait()
  expect(previous.getAttribute("aria-label")).toBe("Previous month")
})

test("a copied calendar's grid label follows its month", async () => {
  defineCalendarElements()
  document.body.innerHTML = `<ui-calendar month="2026-10"><ui-calendar-next><button>›</button></ui-calendar-next><ui-calendar-grid></ui-calendar-grid></ui-calendar>`
  await wait()
  const copy = document
    .querySelector("ui-calendar")!
    .cloneNode(true) as HTMLElement
  document.body.replaceChildren(copy)
  await wait()
  copy.querySelector("button")!.click()
  await wait()
  expect(copy.querySelector('[role="grid"]')!.getAttribute("aria-label")).toBe(
    "November 2026"
  )
})

test("a combobox input keeps the autocomplete written on it, and its role", async () => {
  ElementInternals.prototype.setFormValue ??= () => {}
  ElementInternals.prototype.setValidity ??= () => {}
  defineComboboxElements()
  document.body.innerHTML = `<ui-combobox><ui-combobox-input><input autocomplete="email" role="textbox"></ui-combobox-input></ui-combobox>`
  await wait()
  const input = document.querySelector("input")!
  expect(input.getAttribute("autocomplete")).toBe("email")
  expect(input.getAttribute("role")).toBe("combobox")
})

test("a combobox input inside a labelled field keeps the label reference written on it", async () => {
  ElementInternals.prototype.setFormValue ??= () => {}
  ElementInternals.prototype.setValidity ??= () => {}
  defineFieldElements()
  defineComboboxElements()
  document.body.innerHTML = `<ui-field><ui-field-label>Fruit</ui-field-label><ui-combobox><ui-combobox-label>Pick one</ui-combobox-label><ui-combobox-input><input aria-labelledby="mine"></ui-combobox-input></ui-combobox></ui-field>`
  await wait()
  expect(document.querySelector("input")!.getAttribute("aria-labelledby")).toBe(
    "mine"
  )
})

test("a control in a field is named by the label written on it over the field's label", async () => {
  defineFieldElements()
  document.body.innerHTML = `<ui-field><ui-field-label>Email</ui-field-label><input aria-label="Email for a sign-in link"></ui-field>`
  await wait()
  const input = document.querySelector("input")!
  expect(input.hasAttribute("aria-labelledby")).toBe(false)
  input.setAttribute("aria-label", "")
  await wait()
  expect(input.getAttribute("aria-labelledby")).toBe(
    document.querySelector("ui-field-label")!.id
  )
})

test("a popover's content keeps the label written on it over its trigger's name", async () => {
  definePopoverElements()
  document.body.innerHTML = `<ui-popover open><ui-popover-trigger><button>Add deliverable</button></ui-popover-trigger><ui-popover-content aria-label="Add a deliverable"><input aria-label="Name"></ui-popover-content></ui-popover>`
  await wait()
  const content = document.querySelector("ui-popover-content")!
  expect(content.getAttribute("role")).toBe("dialog")
  expect(content.getAttribute("aria-label")).toBe("Add a deliverable")
  expect(content.hasAttribute("aria-labelledby")).toBe(false)
})

test("a carousel and its items keep the role description written on them", async () => {
  defineCarouselElements()
  document.body.innerHTML = `<ui-carousel aria-label="Photos" aria-roledescription="carrousel"><ui-carousel-viewport><ui-carousel-content><ui-carousel-item aria-roledescription="diapositive">A</ui-carousel-item><ui-carousel-item>B</ui-carousel-item></ui-carousel-content></ui-carousel-viewport></ui-carousel>`
  await wait()
  const [own, made] = document.querySelectorAll("ui-carousel-item")
  expect(
    document.querySelector("ui-carousel")!.getAttribute("aria-roledescription")
  ).toBe("carrousel")
  expect(own!.getAttribute("aria-roledescription")).toBe("diapositive")
  expect(made!.getAttribute("aria-roledescription")).toBe("slide")
})
