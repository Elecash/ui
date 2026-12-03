// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { expect, test, vi } from "vitest"
import { createAgent } from "../src/agent"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "../src/tooltip"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}
Element.prototype.getAnimations ??= () => []

test.each([false, true])(
  "a label a tooltip shares with its popup's trigger names the popup (tooltip open: %s)",
  async (open) => {
    const onOpenChange = vi.fn()
    const root = createRoot(
      document.body.appendChild(document.createElement("div"))
    )
    await React.act(async () =>
      root.render(
        <Popover onOpenChange={onOpenChange}>
          <Tooltip type="description" defaultOpen={open}>
            <TooltipTrigger
              render={
                <PopoverTrigger aria-label="Text color">A</PopoverTrigger>
              }
            />
            <TooltipContent>Text color</TooltipContent>
          </Tooltip>
          <PopoverContent aria-label="Colors">Swatches</PopoverContent>
        </Popover>
      )
    )
    const agent = createAgent()
    expect(
      agent.snapshot().filter((item) => item.label === "Text color")
    ).toHaveLength(open ? 2 : 1)
    const result = await React.act(() =>
      agent.act({
        steps: [{ ref: "Text color", action: "setOpen", args: [true] }],
      })
    )
    expect(result.ok, result.error?.message).toBe(true)
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything())
    await React.act(async () => root.unmount())
    document.body.replaceChildren()
  }
)
