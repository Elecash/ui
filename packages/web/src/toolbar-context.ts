import type { ToolbarApi } from "@ui-sdk/core/toolbar"
import { instanceOf } from "./define-element"

// The toolbar an element sits in, read when needed, since it may upgrade
// later, and whether a toolbar group around it is disabled.
const toolbarOf = (el: HTMLElement) => () =>
  instanceOf<ToolbarApi>(
    el.parentElement?.closest("ui-toolbar")
  )?.api.internal.scopeIn(
    !!el.parentElement?.closest(
      'ui-toolbar-group[disabled]:not([disabled="false"])'
    )
  )

export { toolbarOf }
