import { tabs } from "@ui-sdk/core/tabs"
import { tabsIndicator, tabsItemIcons } from "@ui-sdk/core/renderer"
import { defineComponent } from "vue"
import { createParts, withElement } from "./create-parts"
import { defineItemIcon } from "./item-icon"
import {
  optionalBoolean,
  useHandle,
  usePart,
  type PartSlots,
} from "./use-primitive"

const parts = createParts(tabs, {
  root: "div",
  list: "div",
  tab: "button",
  panel: "div",
})

/**
 * Layered sections of content, one shown at a time.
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
 * An icon inside a tab. A tab with only an icon needs an `aria-label`. Screen
 * readers skip it, and `mirror` flips it in right-to-left text.
 * @stable
 */
const TabsTabIcon = /* @__PURE__ */ defineItemIcon(
  "TabsTabIcon",
  tabs,
  "tab-icon",
  tabsItemIcons
)

/**
 * Marks the selected tab. Its box comes from the `--active-tab-*` variables, measured from the tab list.
 * @stable
 */
const TabsIndicator = /* @__PURE__ */ withElement(
  "span",
  /* @__PURE__ */ defineComponent({
    name: "TabsIndicator",
    inheritAttrs: false,
    props: { followHover: optionalBoolean },
    slots: Object as PartSlots<typeof tabs, "indicator">,
    setup(props) {
      const owner = useHandle(tabs)
      owner.instance.use(tabsIndicator)
      return usePart(
        owner,
        "indicator",
        () => ({ followHover: props.followHover }),
        undefined,
        "span"
      )
    },
  })
)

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
