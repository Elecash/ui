import {
  tabs,
  type TabsIndicatorProps,
  type TabsIndicatorState,
  type TabsTabIconProps,
  type TabsTabIconState,
} from "@ui-sdk/core/tabs"
import { tabsIndicator, tabsItemIcons } from "@ui-sdk/core/renderer"
import { createUniqueId, omit } from "solid-js"
import {
  createParts,
  useNearest,
  usePart,
  type PartProps,
} from "./use-primitive"

const parts = createParts(tabs, {
  root: "div",
  list: "div",
  tab: "button",
  panel: "div",
})

function useTabs() {
  const owner = useNearest(tabs)
  if (!owner) {
    throw new Error("Tabs parts must be used inside <Tabs>.")
  }
  return owner
}

/**
 * Layered sections of content, one shown at a time.
 * `T` is inferred from `value`, `defaultValue` or `onValueChange`.
 * @stable
 */
const Tabs = parts.Root

/**
 * The row of tabs, a tablist with one tab stop and arrow keys between its tabs.
 * @stable
 */
const TabsList = parts.List

/**
 * A tab. Selecting it shows the panel with the same `value`.
 * @stable
 */
const TabsTab = parts.Tab

/**
 * An icon inside a tab. A tab with only an icon needs an `aria-label`. Screen readers skip it, and
 * `mirror` flips it in right-to-left text.
 * @stable
 */
function TabsTabIcon(
  props: PartProps<"span", TabsTabIconState> & TabsTabIconProps
) {
  const owner = useTabs()
  owner.instance.use(tabsItemIcons)
  const id = createUniqueId()
  return usePart(
    owner,
    "tab-icon",
    () => ({ id, mirror: props.mirror }),
    omit(props, "mirror"),
    "span"
  )
}

/**
 * Marks the selected tab. Its box comes from the `--active-tab-*` variables, measured from the tab list.
 * @stable
 */
function TabsIndicator(
  props: PartProps<"span", TabsIndicatorState> & TabsIndicatorProps
) {
  const owner = useTabs()
  owner.instance.use(tabsIndicator)
  return usePart(
    owner,
    "indicator",
    () => ({ followHover: props.followHover }),
    omit(props, "followHover"),
    "span"
  )
}

/**
 * The content of the tab with the same `value`, shown while that tab is selected.
 * @stable
 */
const TabsPanel = parts.Panel

export { createTabsController } from "@ui-sdk/core/tabs"
export type {
  TabsApi,
  TabsChangeOptions,
  TabsController,
  TabsDirection,
  TabsIndicatorProps,
  TabsIndicatorState,
  TabsListState,
  TabsOptions,
  TabsOrientation,
  TabsPanelProps,
  TabsPanelState,
  TabsPrimitive,
  TabsState,
  TabsTabIconProps,
  TabsTabIconState,
  TabsTabProps,
  TabsTabState,
  TabsValueChangeReason,
} from "@ui-sdk/core/tabs"

export { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab, TabsTabIcon }
