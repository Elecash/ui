# @ui-sdk/solid

## 0.1.0-beta.26

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.26

## 0.1.0-beta.25

### Minor Changes

- 11ee2cb: Carousel sets `--carousel-page-height` on its root, the height of the tallest slide on the current page, so a viewport can follow its slides' height.
- 85f8589: Add `DialogViewport` (`uiDialogViewport` in Angular, `<ui-dialog-viewport>` for web components): a full-screen element around the content, which goes into the top layer in its place. Give it `overflow-y: auto` to scroll a dialog taller than the screen over the page. A press on it outside the content is an outside press.
- ec55c6a: Menu has an Arrow part, `MenuArrow`, like Popover, Select and Tooltip. Put it inside the content and it points at the trigger from the side the menu landed on, with `data-side`, `data-align` and `data-arrow-clamped`. `arrowPadding` on the content, which had no arrow to act on, now keeps it away from the corners. It isn't rendered while the menu shows as a sheet. A menu without the part ships none of its code.
- 7bbbbf3: Rating takes `previewOnHover`. Set it to `false` to keep showing the score while a pointer moves over the stars.
- 6295f0c: A double-click on a Resizable handle with no collapsible panel beside it puts the handle back where the layout started, with the reason `"handle-reset"`.
- c5672f8: Add `initialFocus` and `finalFocus` to Select's content, with the same values as on Popover. `initialFocus` wins over Select's own choice of the selected item or the search field, and over a tap focusing the list, so a searchable select can focus its search field on touch. `finalFocus` chooses where focus goes when the list closes. Left unset, focus works as before.
- 82f8826: A toast now carries `--toast-duration`, how long its timer runs, and `data-paused` while its timer is paused, with `paused` in its state. A new `ToastProgress` part is the bar that goes with them: time its animation with the variable and pause it under its own `data-paused`. It goes back to its start when the timer restarts, on an update or when `onDismiss` cancels a timeout, and it isn't rendered for a toast that stays until it's dismissed. A bar that mounts late, or comes back after `maxVisible` pushed its toast out, starts from the time already gone. `web.css` gives it a default look. A closing toast's bar stands still, and an exit no longer waits for an animation inside that was paused before it began, like a bar under the pointer.
- c4d8976: Toggle's `pressed` takes `"mixed"`, which shows it as partly pressed with `aria-pressed="mixed"` and `data-mixed`, like Bold over a selection that's partly bold. A press asks for `true`.
- e8f7407: Add `onHighlight` to Trigger Menu and `index` to its items, as Select has, so a long list can be virtualized. `onHighlight` (`@highlight` in Vue, `(highlight)` in Angular, the `highlight` event for web components) reports the highlighted item and its index among the matching items, so the app can bring a row that isn't rendered into view. An item's `index` sets `aria-posinset` and `aria-setsize` from the whole list. A `<ui-trigger-menu-list>` drops the items it rendered from data once the page renders rows of its own, as `<ui-select-list>` does.
- d35771f: A TriggerMenu trigger takes `maxVisible`, which caps how many of its items show once filtered.

### Patch Changes

- 183f43b: A Menu's and a Command's `onAction`, their items' `onSelect` and a Tree's `onAction` now hear `source`, how the item was chosen, like `"agent"`, as a Button's `onClick` does.
- 372e6a0: `@ui-sdk/react/button` and `@ui-sdk/solid/button` export `ButtonProps`, the props of `Button`, for wrappers to name.
- 7c8571c: A Combobox with `items` renders no list of its own when you place a `ComboboxList` yourself, inside a `ComboboxContent` or not. Before, a list placed outside a `ComboboxContent` got a second list beside it with the same id, and each item twice.
- 0129097: A Field no longer takes a control inside a Combobox's or Date Picker's popup as its own, or reads its validity, so a search input in a Combobox's content or a Time Input in a Date Picker keeps its own name, and the Field's label and description stay with the Field's own control. A Combobox's input stays the Field's control while a sheet holds it in its header.
- 57c49f9: A control inside a `Field` with an `aria-label` of its own is now named by it, from the server's HTML on, instead of by the field's label.

  In React, Vue and Solid, `useFieldControl().props()` gives way to the control's own `aria-label` when it isn't blank, and leaves the field's label off it.

- 0bb3e62: A nested dialog without a trigger that opens with its parent now lands above it when either one renders into a `container`, with focus inside it, and Escape closes it first.
- 64223f1: Smaller bundles. Optional parts of tabs, tooltip, select and combobox, like a tab indicator, a tooltip arrow or a select's clear button, ship only when a page renders them. Solid no longer bundles the signals store, and production builds drop development-only diagnostics.
- 83aa865: A component around a primitive's root can give every part its attributes, like the classes of a theme, without a component around each part. It takes the primitive and a function of a part's slot and the attributes it was given: `providePartAttributes` in Vue and Svelte, `PartAttributesProvider` in React and Solid, `providePartAttributes` in a component's `providers` in Angular, and `providePartAttributes(element, primitive, fn)` for web components. In Angular and for web components a part's own attributes are on its element, so the function gets none and what it returns joins them. It's experimental.
- 879f30e: `Input`, `Textarea` and `PasswordInputControl` take the native `onSelect` handler, which runs when text in the field is selected.
- 2d80edd: A Segmented Control inside a Toolbar joins the toolbar's single tab stop like a Toggle Group, and a disabled toolbar or toolbar group disables it. Breaking: inside a toolbar, arrow keys now only move focus and no longer check the next item, and Enter checks the focused item instead of submitting the form. Check items there with Space, Enter or a press, or move the control out of the toolbar to keep the radio group keys.
- 5b6fc41: Components no longer report `RUN_WITH_ANCESTOR_OWNER` in development on Solid 2.0.5. The owners a component's parts and their delivered options hang off are now made when the component is set up, instead of the first time a part reads them, and Pagination's list does the same for its items.
- d0797bf: A plain child of `RatingItem`, like an icon, is made once per star instead of twice, so a server-rendered rating hydrates without a key miss for each star.
- 1142a20: A server-rendered Select, Combobox, Listbox, Menu, Dialog or Tooltip hydrates when its root's props, or a Dialog or Tooltip trigger's or a Menu item's, come through a wrapper that spreads `omit(props)` beside a prop of its own. These parts now build the same tree on the server and the client whatever props they're given.
- f14f42c: A Solid toolbar rendered on the server puts its tab stop on its first item when that item renders through `render` or sits inside another component, like a `ToolbarButton` that renders a `SelectTrigger` inside a `Select`. Before, the server's HTML gave the stop to a later item until the page hydrated.
- 1b874ab: A Token Input's first markup no longer gives each token's hidden label a `style` attribute, so a page rendered in the browser under a strict `style-src` without `style-src-attr 'unsafe-inline'` sees no violation. The label comes with the tokens the editor renders once it binds.
- Updated @ui-sdk/core to 0.1.0-beta.25

## 0.1.0-beta.24

### Minor Changes

- 29dd15f: Add `weekdayFormat="two-letter"` to Calendar and Date Picker, for weekday headers like Su and Mo. Where two letters would repeat in a locale, it shows the short names. `weekdayNames()` takes `"two-letter"` too.
- 2433a83: Carousel's root state adds `canPrevious` and `canNext`, and its controller adds `subscribe(listener)`, which calls `listener` whenever the carousel changes and when one attaches or leaves, so the page and whether there's a page either way can show outside the carousel.
- ff41230: Accept `"inline-start"` and `"inline-end"` as a popup's `side`, and as a Drawer's, the same as `"start"` and `"end"`, so CSS logical values work as written.
- e5c01c9: Add `SelectScrollUpArrow` and `SelectScrollDownArrow` (`uiSelectScrollUpArrow` and `uiSelectScrollDownArrow` in Angular, `<ui-select-scroll-up-arrow>` and `<ui-select-scroll-down-arrow>` for web components). Resting the pointer on one scrolls the list that way, and each hides while the list can't scroll further.
- 2276079: Add `thumbAlignment` to Slider. `"edge"` keeps each thumb inside the track: at the minimum its start edge meets the track's start, at the maximum its end edge meets the track's end. It's positioned in CSS with nothing measured, so server markup is right before hydration, and a press still lands the thumb's center under the pointer.

### Patch Changes

- a96bc5e: Export `SelectSharedOptions`, `ComboboxSharedOptions` and `ListboxSharedOptions`, the options that don't depend on `multiple`, for a wrapper component's props. An interface can't extend `SelectOptions`, a union over `multiple`, and Vue's `defineProps` can't resolve it.
- b751b37: OTPInput passes `aria-busy`, `aria-required`, `aria-errormessage` and `aria-details` to its input, with its naming props, instead of to the root.
- d8eb28a: In Solid, a toggle or checkbox in a controlled group now settles in the flush where the group's `value` changes, so one whose props read the same signal no longer runs twice for one press.
- 941398e: An object option from a store, like an image cropper's `crop`, follows a field changed in place.
- e7bc860: A toolbar that starts with a `ToolbarGroup` puts its tab stop on the group's first item in the server's HTML.
- Updated @ui-sdk/core to 0.1.0-beta.24

## 0.1.0-beta.23

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.23

## 0.1.0-beta.22

### Patch Changes

- 09b5f96: Hydrate a server-rendered Select whose trigger comes through a component of your own that spreads its props.
- Updated @ui-sdk/core to 0.1.0-beta.22

## 0.1.0-beta.21

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.21

## 0.1.0-beta.20

### Patch Changes

- ab86b73: Solid components do less work as they mount and update, which speeds up pages with many parts, like long lists and menus.
- Updated @ui-sdk/core to 0.1.0-beta.20

## 0.1.0-beta.19

### Patch Changes

- 287cab6: A closed Popover, Hover Card, Dialog, Alert Dialog and Drawer waits for its first use to set itself up, like Menu and Tooltip, unless it has `open`, `defaultOpen`, a `controller` or a `presentation`. Parts that aren't shown take less work to mount in every framework.
- f49311f: Each `ColorPickerInput` in a color picker is its own part, so every one shows the picker's value and takes a typed color, like a field beside the trigger and another in a popover.
- f8f3301: A Menu radio group without a `name` keeps the person's choice after the menu closes and its content unmounts. It's kept by the group's place among the menu's unnamed radio groups, so give a group that's shown only some of the time a `name`.
- b33fc55: A controlled `PasswordInput` now keeps showing its value when the parent doesn't take a change, as `Input` does.
- 798e7c1: A part rendered through `render` as a component, like UI SDK's own Button, gets `disabled`, `hidden`, `readonly`, `required`, `inert` and `multiple` as `true`, as React's and Vue's adapters give them. A disabled Popover trigger, File Input trigger or Image Cropper button rendered as a Button is now disabled.
- b80945c: A controlled `Input`, `Textarea` or `PasswordInput` puts a value its parent kept back in its own field after any change, like one a controller makes from a button's click.
- 9da5590: A Menu trigger whose props come through a wrapper's spread, with a function `render`, hydrates again without a mismatch.
- 2fd1edb: A server-rendered part whose `render` comes through a wrapper's merged props hydrates again, instead of making a new element.
- c12c3ea: A Solid part's `Show` condition, like a Menu content's, runs again only when the part's presence changes, not on every change the part hears.
- 025d6d7: A Solid part whose key moves to another element in the same update, like a Calendar week row that the next month shows too, keeps each element on its own part, so no "two parts share the key" warning shows.
- Updated @ui-sdk/core to 0.1.0-beta.19

## 0.1.0-beta.18

### Patch Changes

- 0dbff31: A Checkbox in a Field of its own inside a CheckboxGroup takes that field from the server's HTML on: its label names it and the field's `disabled` disables it, like a checkbox outside a group.
- 60e18e1: Parts take less work to render, bind and update, most of all in Solid, and a closed Menu waits for its first use to set itself up.
- 7cf20f0: A part follows its `render` when it changes after mount, so a Button whose `render` stops returning a link renders a button again.
- Updated @ui-sdk/core to 0.1.0-beta.18

## 0.1.0-beta.17

### Patch Changes

- 84693d9: A `MenuItemIndicator` inside a controlled `MenuCheckboxItem` now follows its `checked` prop.
- Updated @ui-sdk/core to 0.1.0-beta.17

## 0.1.0-beta.16

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.16

## 0.1.0-beta.15

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.15

## 0.1.0-beta.14

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.14

## 0.1.0-beta.13

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.13

## 0.1.0-beta.12

### Patch Changes

- ab55044: A Solid root whose controlled option is still loading, like `<Switch checked={checked()}>` over an async memo, now waits under your `<Loading>` and renders once the value arrives. Before, the component that rendered the root was made again each time, so its source never finished loading.
- Updated @ui-sdk/core to 0.1.0-beta.12

## 0.1.0-beta.11

### Patch Changes

- 8b452a3: `@ui-sdk/solid` now needs the stable Solid 2: `solid-js` and `@solidjs/web` 2.0.0 or newer. If your app is on a Solid 2 release candidate, move both to `^2.0.0`.
- Updated @ui-sdk/core to 0.1.0-beta.11

## 0.1.0-beta.10

### Patch Changes

- 81943ed: Give each `FieldDescription` an id of its own, so a control with two descriptions is described by both.
- Updated @ui-sdk/core to 0.1.0-beta.10

## 0.1.0-beta.9

### Patch Changes

- fcb4382: Dialog and Popover content take `inline`, which renders the content (and a dialog's backdrop) where it is in the page instead of the top layer, so it can stay inside a frame. An inline popover is placed by your CSS.
- da25ba4: Combobox, Autocomplete and Listbox controllers take `highlight(value)` and `getHighlighted()`, so code can put the highlight on a particular item, like the row a cascading picker came back from. `onHighlight` fires for it, and the item scrolls into view. While focus is outside a Listbox, `highlight` gives the option the tab stop instead.
- bf17e93: Listbox takes `virtualFocus` to keep focus on the list itself. Arrow keys, Home, End and typing move a highlight, the list points at it with `aria-activedescendant`, and a press chooses an option without moving focus.
- 1a04e0d: Select takes `virtualFocus` to keep focus on the trigger while the list is open, as on a native select. Arrow keys, Home, End and typing move the highlight, the trigger points at it with `aria-activedescendant`, and Tab closes the list and moves on.
- Updated @ui-sdk/core to 0.1.0-beta.9

## 0.1.0-beta.8

### Patch Changes

- 43ee542: An Autocomplete's `onValueChange` details carry `item`, the chosen suggestion's `value` and `label`, when a suggestion is chosen, so two suggestions with the same label can be told apart. The new `AutocompleteValueChangeDetails` type describes them.
- 7e2ebe9: Pagination takes `disabled`: every page and step then does what a step at its end does (`aria-disabled`, `data-disabled`, no `href`, presses ignored), and the root gets `data-disabled`. A controller still changes the page.
- 13a1ae4: Segmented Control's indicator gets `data-activation-direction`, like Tabs' indicator: `"none"` on its first placement, so a transition can skip it, then which way the checked item moved.
- 7e5834f: The hidden field a Select, Combobox or Listbox renders for its form is now a `<textarea>`, so Enter in the form's one text field submits a form without a submit button, like it does next to a native `<select>`.
- 649df7f: A Solid `Input` or `Textarea` whose `value` the parent doesn't update now keeps showing that value as you type, like in React. Before, the typed text stayed and the form submitted it.
- Updated @ui-sdk/core to 0.1.0-beta.8

## 0.1.0-beta.7

### Patch Changes

- e154ead: In server-rendered HTML, the control of a Field marked `invalid` now names its first shown error in `aria-describedby`, including a `FieldError` with `match`. Every error shown at once keeps an id of its own.
- 7f35e97: A part's event handler that runs while another component renders, like a focus change that component makes, no longer logs Solid's `STRICT_READ_UNTRACKED` warning for each reactive prop it reads.
- f3fe140: Items that keep their component but change value in place, like `<For keyed={false}>` reversed, stay reachable with the arrow keys in Select, Tabs and other lists.
- Updated @ui-sdk/core to 0.1.0-beta.7

## 0.1.0-beta.6

### Patch Changes

- 6a42eae: In Solid, a `FileInputItem` given spread props no longer logs a `STRICT_READ_UNTRACKED` warning in development for each file, and a `FileInputItemRemove` inside an item follows that item's `file` when it changes.
- 5400266: In Solid, `CommandItem`, `SelectSelectAll` and `ComboboxSelectAll` follow their group's props: a group given spread props no longer logs a `STRICT_READ_UNTRACKED` warning in development, and an item keeps up with a group whose `id` changes.
- 5132798: Select, Combobox, Autocomplete, Menu, Command and the trigger menu write no signal while the server renders them, and an open Select, Combobox or Autocomplete with `items` and its own content renders one list on the server, the one hydration keeps.
- 12431a4: In Solid, a `TreeItemLabel`, `TreeItemIndicator` and `TreeItemCheckbox` now follow their item. One whose item has a `TreeGroup` carries `data-branch` and `data-expanded`, so an indicator styled with them shows and turns, and a change to the item's `disabled` or `branch` reaches them.
- Updated dependencies [7cfedda]
- Updated dependencies [2087c1e]
- Updated dependencies [6531579]
- Updated dependencies [6776fc2]
- Updated dependencies [b003f2a]
- Updated dependencies [85ff859]
- Updated dependencies [0e80ddb]
- Updated dependencies [83c1863]
- Updated dependencies [203f75c]
- Updated dependencies [0406bb1]
- Updated dependencies [a63834d]
- Updated dependencies [4a4cfb0]
- Updated dependencies [9525c67]
- Updated dependencies [7709e0c]
- Updated dependencies [dfc8eae]
- Updated dependencies [9fa96f9]
- Updated dependencies [1a703c3]
- Updated dependencies [f64c466]
- Updated dependencies [e844918]
- Updated dependencies [fc6ced5]
- Updated dependencies [c0373e4]
- Updated dependencies [2a961bc]
- Updated dependencies [c705ecf]
- Updated dependencies [0e71042]
- Updated dependencies [33ce1e0]
- Updated dependencies [7695b23]
- Updated dependencies [e1ccd55]
- Updated dependencies [81488c4]
- Updated dependencies [79d482c]
- Updated dependencies [aa4b725]
- Updated dependencies [6efa592]
- Updated dependencies [1885f8c]
- Updated dependencies [6f4f9cf]
- Updated dependencies [605d49f]
- Updated dependencies [740fe4c]
- Updated dependencies [11edd0a]
- Updated dependencies [a108b05]
- Updated dependencies [243bdbf]
- Updated dependencies [f6bb2a7]
- Updated dependencies [ab22cc4]
- Updated dependencies [57e3d0b]
- Updated dependencies [ee3d64a]
- Updated dependencies [7d93609]
- Updated dependencies [94d414e]
- Updated dependencies [c8999f6]
- Updated dependencies [9f2eb57]
  - @ui-sdk/core@0.1.0-beta.6

## 0.1.0-beta.5

### Patch Changes

- Updated dependencies [75c3588]
- Updated dependencies [452f851]
- Updated dependencies [2b4ed26]
- Updated dependencies [8228013]
- Updated dependencies [7bb89c2]
  - @ui-sdk/core@0.1.0-beta.5

## 0.1.0-beta.4

### Patch Changes

- Updated dependencies [4e529d2]
  - @ui-sdk/core@0.1.0-beta.4

## 0.1.0-beta.3

### Patch Changes

- Updated dependencies [a6dc4e0]
- Updated dependencies [220c1a0]
- Updated dependencies [adc59ce]
  - @ui-sdk/core@0.1.0-beta.3

## 0.1.0-beta.2

### Patch Changes

- 3aa0973: A `SelectTrigger` connected through `controller` outside its `Select`, inside a `Field`, takes the field's control id and label in the server HTML, so the `FieldLabel` points at it before the page hydrates.
- Updated dependencies [d699609]
- Updated dependencies [c53df2f]
  - @ui-sdk/core@0.1.0-beta.2

## 0.1.0-beta.1

### Minor Changes

- Initial release
