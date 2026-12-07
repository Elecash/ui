import { definePrimitive } from "@ui-sdk/core"
import { render } from "@solidjs/web"
import { createSignal, DEV, flush, For, type Owner } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { Button } from "../src/button"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "../src/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/menu"
import {
  Pagination,
  PaginationItem,
  PaginationLink,
  PaginationList,
} from "../src/pagination"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"
import { Select, SelectContent, SelectItem, SelectTrigger } from "../src/select"
import { Switch } from "../src/switch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "../src/tooltip"
import { usePart, usePrimitive } from "../src/use-primitive"

// Solid 2.0.5 reports RUN_WITH_ANCESTOR_OWNER when `runWithOwner` re-enters an
// ancestor of the running code and creates a computation directly under it.
// The release pinned here doesn't, so this test makes the same check.
const { entries } = vi.hoisted(() => ({
  entries: [] as { owner: Owner | null; from: Owner | null }[],
}))

vi.mock("solid-js", async (importOriginal) => {
  const solid = await importOriginal<typeof import("solid-js")>()
  return {
    ...solid,
    runWithOwner: ((owner, fn) => {
      entries.push({ owner, from: solid.getOwner() })
      try {
        return solid.runWithOwner(owner, fn)
      } finally {
        entries.pop()
      }
    }) as typeof solid.runWithOwner,
  }
})

let dispose = () => {}

afterEach(() => {
  dispose()
  DEV!.hooks.onOwner = undefined
  document.body.replaceChildren()
})

function isAncestor(owner: Owner, of: Owner | null) {
  let parent = of && DEV!.getParent(of)
  while (parent && parent !== owner) {
    parent = DEV!.getParent(parent)
  }
  return parent === owner
}

function ancestorOwners(code: () => any, act = () => {}) {
  const found: (string | undefined)[] = []
  DEV!.hooks.onOwner = (node) => {
    const entry = entries.at(-1)
    if (
      entry?.owner &&
      DEV!.getParent(node) === entry.owner &&
      isAncestor(entry.owner, entry.from)
    ) {
      found.push(entry.owner._name)
    }
  }
  const root = document.body.appendChild(document.createElement("div"))
  dispose = render(code, root)
  flush()
  act()
  flush()
  return found
}

test("components create no computation on an ancestor's owner", () => {
  const [tab, setTab] = createSignal("one")
  const [on, setOn] = createSignal(false)
  const found = ancestorOwners(
    () => (
      <>
        <Button>Save</Button>
        <Tooltip defaultOpen>
          <TooltipTrigger>Help</TooltipTrigger>
          <TooltipContent>More about saving</TooltipContent>
        </Tooltip>
        <Select defaultOpen>
          <SelectTrigger />
          <SelectContent>
            <SelectItem value="basic" label="Basic" />
            <SelectItem value="pro" label="Pro" />
          </SelectContent>
        </Select>
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogClose>Close</DialogClose>
          </DialogContent>
        </Dialog>
        <Menu defaultOpen>
          <MenuTrigger>Actions</MenuTrigger>
          <MenuContent>
            <MenuItem>Copy</MenuItem>
          </MenuContent>
        </Menu>
        <Popover defaultOpen>
          <PopoverTrigger>Share</PopoverTrigger>
          <PopoverContent>Link</PopoverContent>
        </Popover>
        <Tabs value={tab()} onValueChange={(value) => setTab(value as string)}>
          <TabsList>
            <TabsTab
              value="one"
              class={(state) => (state.selected ? "on" : "off")}
            >
              One
            </TabsTab>
            <TabsTab value="two">Two</TabsTab>
          </TabsList>
          <TabsPanel value="one">First</TabsPanel>
          <TabsPanel value="two">Second</TabsPanel>
        </Tabs>
        <Switch checked={on()} onCheckedChange={setOn} />
        <Pagination aria-label="Pages" defaultPage={3} pageCount={9}>
          <PaginationList>
            {(state) => (
              <For each={state.items}>
                {(item) => (
                  <PaginationItem>
                    {typeof item === "number" ? (
                      <PaginationLink page={item} />
                    ) : null}
                  </PaginationItem>
                )}
              </For>
            )}
          </PaginationList>
        </Pagination>
      </>
    ),
    () => {
      setTab("two")
      setOn(true)
    }
  )
  expect(found).toEqual([])
})

const marker = definePrimitive({
  name: "synced-marker",
  state: (options: { x?: number }) => ({ x: options.x ?? 0 }),
  sync: (options) => (options.x === undefined ? {} : { x: options.x }),
  api: () => ({}),
  slots: (slot) => ({
    dot: slot<{}, { x: number }>({ state: (state) => ({ x: state.x }) }),
  }),
})

test("a part whose state is the first to read a controlled option creates nothing on an ancestor's owner", () => {
  const [x, setX] = createSignal(1)
  const found = ancestorOwners(
    () => {
      const handle = usePrimitive(marker, () => ({ x: x() }))
      return usePart(handle, "dot", undefined, {
        class: (state) => `x-${state.x}`,
      })
    },
    () => setX(2)
  )
  expect(document.querySelector(".x-2")).not.toBeNull()
  expect(found).toEqual([])
})
