// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { Checkbox, CheckboxIndicator } from "../src/checkbox"
import { Dialog, DialogBackdrop, DialogContent } from "../src/dialog"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "../src/navigation-menu"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"
import { Radio, RadioGroup, RadioIndicator } from "../src/radio"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined
afterEach(async () => {
  await act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

// Reads the leaving part in a layout effect that runs before the
// component's own, where a style read would start its transitions.
function Measure({ dep, read }: { dep: unknown; read: () => void }) {
  React.useLayoutEffect(read, [dep])
  return null
}

async function readsWhileLeaving(
  render: (read: () => void) => React.ReactNode,
  selector: string,
  press: () => HTMLElement
) {
  const seen: string[] = []
  const read = () => {
    for (const el of document.querySelectorAll(selector)) {
      seen.push(el.hasAttribute("data-ending-style") ? "ending" : "state only")
    }
  }
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await act(async () => root!.render(render(read)))
  await act(
    () =>
      new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
  )
  seen.length = 0
  await act(async () => press().click())
  return seen
}

const button = (name: string) => () =>
  [...document.querySelectorAll<HTMLElement>("button")].find(
    (el) => el.textContent === name
  )!

function ControlledCheckbox({ read }: { read: () => void }) {
  const [checked, setChecked] = React.useState<boolean | "indeterminate">(true)
  return (
    <>
      <Measure dep={checked} read={read} />
      <Checkbox
        aria-label="Terms"
        checked={checked}
        onCheckedChange={setChecked}
      >
        <CheckboxIndicator />
      </Checkbox>
    </>
  )
}

function ControlledRadioGroup({ read }: { read: () => void }) {
  const [value, setValue] = React.useState<string | null>("a")
  return (
    <>
      <Measure dep={value} read={read} />
      <RadioGroup aria-label="Plan" value={value} onValueChange={setValue}>
        <Radio value="a" aria-label="A">
          <RadioIndicator data-testid="a" />
        </Radio>
        <Radio value="b" aria-label="B">
          <RadioIndicator />
        </Radio>
      </RadioGroup>
    </>
  )
}

function ControlledTabs({ read }: { read: () => void }) {
  const [value, setValue] = React.useState<string | null>("a")
  return (
    <>
      <Measure dep={value} read={read} />
      <Tabs value={value} onValueChange={setValue}>
        <TabsList aria-label="Sections">
          <TabsTab value="a">A</TabsTab>
          <TabsTab value="b">B</TabsTab>
        </TabsList>
        <TabsPanel value="a" data-testid="a">
          A
        </TabsPanel>
        <TabsPanel value="b">B</TabsPanel>
      </Tabs>
    </>
  )
}

function ControlledPopover({ read }: { read: () => void }) {
  const [open, setOpen] = React.useState(true)
  return (
    <>
      <Measure dep={open} read={read} />
      <button onClick={() => setOpen(false)}>Hide</button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger>Details</PopoverTrigger>
        <PopoverContent aria-label="Details">Text</PopoverContent>
      </Popover>
    </>
  )
}

function ControlledDialog({ read }: { read: () => void }) {
  const [open, setOpen] = React.useState(true)
  return (
    <>
      <Measure dep={open} read={read} />
      <button onClick={() => setOpen(false)}>Hide</button>
      <Dialog open={open} onOpenChange={setOpen} modal={false}>
        <DialogBackdrop />
        <DialogContent aria-label="Details">Text</DialogContent>
      </Dialog>
    </>
  )
}

function ControlledNavigationMenu({
  read,
  next,
  viewport,
}: {
  read: () => void
  next: string | null
  viewport: boolean
}) {
  const [value, setValue] = React.useState<string | null>("a")
  return (
    <>
      <Measure dep={value} read={read} />
      <button onClick={() => setValue(next)}>Move</button>
      <NavigationMenu aria-label="Main" value={value} onValueChange={setValue}>
        <NavigationMenuList>
          {["a", "b"].map((item) => (
            <NavigationMenuItem key={item} value={item}>
              <NavigationMenuTrigger>{item}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <NavigationMenuLink href={`#${item}`}>
                  {item}
                </NavigationMenuLink>
              </NavigationMenuContent>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
        {viewport && <NavigationMenuViewport />}
      </NavigationMenu>
    </>
  )
}

test("a controlled checkbox's indicator gets its ending style with its unchecked state", async () => {
  const seen = await readsWhileLeaving(
    (read) => <ControlledCheckbox read={read} />,
    '[data-slot="checkbox-indicator"][data-unchecked]',
    () => document.querySelector<HTMLElement>('[role="checkbox"]')!
  )
  expect(seen).toEqual(["ending"])
})

test("a controlled radio group's indicator gets its ending style with its unchecked state", async () => {
  const seen = await readsWhileLeaving(
    (read) => <ControlledRadioGroup read={read} />,
    '[data-testid="a"][data-unchecked]',
    () => document.querySelector<HTMLElement>('[aria-label="B"]')!
  )
  expect(seen).toEqual(["ending"])
})

test("a controlled tabs' previous panel gets its ending style as it's deselected", async () => {
  const seen = await readsWhileLeaving(
    (read) => <ControlledTabs read={read} />,
    '[data-testid="a"]:not([data-selected])',
    () => [...document.querySelectorAll<HTMLElement>('[role="tab"]')][1]!
  )
  expect(seen).toEqual(["ending"])
})

test("a controlled popover's content gets its ending style with its closed state", async () => {
  const seen = await readsWhileLeaving(
    (read) => <ControlledPopover read={read} />,
    '[data-slot="popover-content"][data-closed]',
    button("Hide")
  )
  expect(seen).toEqual(["ending"])
})

test("a controlled dialog's content and backdrop get their ending style with their closed state", async () => {
  const seen = await readsWhileLeaving(
    (read) => <ControlledDialog read={read} />,
    '[data-slot="dialog-backdrop"][data-closed], [data-slot="dialog-content"][data-closed]',
    button("Hide")
  )
  expect(seen).toEqual(["ending", "ending"])
})

test("a controlled navigation menu's viewport gets its ending style with its closed state", async () => {
  const seen = await readsWhileLeaving(
    (read) => <ControlledNavigationMenu read={read} next={null} viewport />,
    '[data-slot="navigation-menu-viewport"][data-closed]',
    button("Move")
  )
  expect(seen).toEqual(["ending"])
})

test("a controlled navigation menu's content gets its ending style as another takes the viewport", async () => {
  const seen = await readsWhileLeaving(
    (read) => <ControlledNavigationMenu read={read} next="b" viewport />,
    '[data-slot="navigation-menu-content"][data-closed]:not([hidden])',
    button("Move")
  )
  expect(seen).toEqual(["ending"])
})

test("a controlled navigation menu's content without a viewport gets its ending style with its closed state", async () => {
  const seen = await readsWhileLeaving(
    (read) => (
      <ControlledNavigationMenu read={read} next={null} viewport={false} />
    ),
    '[data-slot="navigation-menu-content"][data-closed]:not([hidden])',
    button("Move")
  )
  expect(seen).toEqual(["ending"])
})
