// @vitest-environment jsdom
import { Component, signal } from "@angular/core"
import { expect, onTestFinished, test } from "vitest"
import { Input, InputClear, InputGroup } from "../src/input"
import { PasswordInput, PasswordInputControl } from "../src/password-input"
import { Textarea } from "../src/textarea"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [Input, PasswordInput, PasswordInputControl, Textarea],
  template: `
    <input uiInput id="code" [value]="text()" (valueChange)="take($event)" />
    <textarea
      uiTextarea
      id="note"
      [value]="text()"
      (valueChange)="take($event)"
    ></textarea>
    <div uiPasswordInput [value]="text()" (valueChange)="take($event)">
      <input uiPasswordInputControl id="pin" />
    </div>
  `,
})
class Short {
  readonly text = signal("abc")

  take(next: string) {
    if (next.length <= 3) {
      this.text.set(next)
    }
  }
}

test("a controlled text field keeps the text its parent kept", async () => {
  const { host, instance, settle } = await mount(Short)
  for (const id of ["code", "note", "pin"]) {
    const field = host.querySelector<HTMLInputElement>(`#${id}`)!
    field.value = "abcd"
    field.dispatchEvent(new Event("input", { bubbles: true }))
    await settle()
    expect(instance.text()).toBe("abc")
    expect(field.value, id).toBe("abc")
  }
})

@Component({
  selector: "test-root",
  imports: [Input, InputClear, InputGroup],
  template: `
    <div uiInputGroup>
      <input uiInput aria-label="Search" [(value)]="value" />
      <button *uiInputClear aria-label="Clear search"></button>
    </div>
  `,
})
class Search {
  readonly value = signal("")
}

// A browser runs the microtasks a listener queued before the next listener.
function checkpointAfterListeners() {
  const proto = HTMLElement.prototype
  const { addEventListener: add, removeEventListener: remove } = proto
  const wrappers = new WeakMap<EventListener, EventListener>()
  const wrap = (listener: EventListenerOrEventListenerObject) => {
    if (typeof listener !== "function") {
      return listener
    }
    let wrapper = wrappers.get(listener)
    if (!wrapper) {
      wrapper = function (this: unknown, event: Event) {
        const queued: VoidFunction[] = []
        const queue = globalThis.queueMicrotask
        globalThis.queueMicrotask = (task) => queued.push(task)
        try {
          listener.call(this, event)
        } finally {
          globalThis.queueMicrotask = queue
        }
        queued.forEach((task) => task())
      }
      wrappers.set(listener, wrapper)
    }
    return wrapper
  }
  proto.addEventListener = function (
    this: HTMLElement,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) {
    add.call(this, type, wrap(listener), options)
  }
  proto.removeEventListener = function (
    this: HTMLElement,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions
  ) {
    remove.call(this, type, wrap(listener), options)
  }
  onTestFinished(() => {
    proto.addEventListener = add
    proto.removeEventListener = remove
  })
}

test("a bound field with a clear button takes typing into and out of empty", async () => {
  checkpointAfterListeners()
  const { host, instance, settle } = await mount(Search)
  const field = host.querySelector("input")!
  const { set } = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value"
  )!
  const type = async (text: string) => {
    set!.call(field, text)
    field.dispatchEvent(new InputEvent("input", { bubbles: true }))
    await settle()
  }
  await type("a")
  expect(field.value).toBe("a")
  expect(instance.value()).toBe("a")
  expect(host.querySelector("button")).not.toBeNull()
  await type("")
  expect(field.value).toBe("")
  expect(instance.value()).toBe("")
  expect(host.querySelector("button")).toBeNull()
})
