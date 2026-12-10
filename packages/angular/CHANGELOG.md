# @ui-sdk/angular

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
- d9110d7: Calendar's month and year selects mark the shown month and year on the server, so they match the heading before the app runs.
- f3c4647: A Combobox on an `<ng-container>` whose input sits in its popup now submits its value open or closed, and renders it on the server: the hidden form inputs go after the trigger.
- ae454f2: A field bound with `[(value)]` and a `*uiInputClear` beside it now takes the first key typed into it, and the keyboard can empty it. The field's bound value is checked against what was typed once the change has reached the field, not when the clear button comes or goes.
- 7f18680: A disabled Close stays disabled while another Close's action runs, and after it fails. A bare `disabled` in the template is taken off the element only for a part that is itself disabled but focusable, not for one that's only blocked by another Close's pending action.
- 90e3e98: An OTP input passes a bound `[aria-busy]`, `[aria-required]`, `[aria-invalid]`, `[aria-errormessage]` or `[aria-details]` to its input and follows its changes, where before the attribute stayed on the root.
- 916dfba: Two parts on one element no longer show whichever synced last once the page is running. Where both write an attribute, the element shows the value of the part that keeps its slot, as React's `render` does, whatever the order of `imports`. A `uiToolbarButton uiToggle` keeps the toolbar's tab stop, and a `uiAlertDialogClose uiButton` keeps the `button` slot.
- 301c02a: An element that an `@if` or `@for` takes out keeps the attributes its part wrote, as in the other adapters, so Chrome can collect a removed Image Cropper's image.
- c31e8e9: `*uiNumberInputScrubAreaCursor` renders in the document body while a scrub runs, as the docs say and the other adapters do, so a transformed or clipping ancestor can't move or hide it.
- 7424bdd: Server HTML now wraps `*uiDrawerContent` in its drawer viewport, and the content of a dialog or popover presented as a sheet in its viewport, as other frameworks do. A drawer open on load sits in place before the app runs.
- cf1cbe3: An `(action)` listener on an element that's both a Button and a dialog's, drawer's or toast's Close or action runs once per press, not twice, and the close waits on the Promise you pass to `waitUntil()`.
- 87a6562: `uiToastAction` and `uiToastClose` on a `<button>` with no `type` get `type="button"`, as in the other adapters, so pressing them no longer submits a form around the toast region.
- 8db9d46: An empty `uiToastClose` with a name of its own, from `aria-label`, `aria-labelledby` or `title`, stays empty instead of showing the toast's `cancel` label, as in the other adapters.
- 916dfba: A toolbar button that's also a menu trigger on an element other than a `<button>`, like `<div uiMenuTrigger uiToolbarButton>`, no longer adds a second tab stop to the toolbar. Its tab index follows the toolbar's arrow keys.
- 0129097: A Field no longer takes a control inside a Combobox's or Date Picker's popup as its own, or reads its validity, so a search input in a Combobox's content or a Time Input in a Date Picker keeps its own name, and the Field's label and description stay with the Field's own control. A Combobox's input stays the Field's control while a sheet holds it in its header.
- 57c49f9: A control inside a `Field` with an `aria-label` of its own is now named by it, from the server's HTML on, instead of by the field's label.

  In React, Vue and Solid, `useFieldControl().props()` gives way to the control's own `aria-label` when it isn't blank, and leaves the field's label off it.

- f3ca99f: Leave a paste into a text field to the field when the clipboard holds text and HTML beside a file, like spreadsheet cells copied with a picture of them, instead of attaching the picture.
- 0bb3e62: A nested dialog without a trigger that opens with its parent now lands above it when either one renders into a `container`, with focus inside it, and Escape closes it first.
- 64223f1: Smaller bundles. Optional parts of tabs, tooltip, select and combobox, like a tab indicator, a tooltip arrow or a select's clear button, ship only when a page renders them. Solid no longer bundles the signals store, and production builds drop development-only diagnostics.
- 83aa865: A component around a primitive's root can give every part its attributes, like the classes of a theme, without a component around each part. It takes the primitive and a function of a part's slot and the attributes it was given: `providePartAttributes` in Vue and Svelte, `PartAttributesProvider` in React and Solid, `providePartAttributes` in a component's `providers` in Angular, and `providePartAttributes(element, primitive, fn)` for web components. In Angular and for web components a part's own attributes are on its element, so the function gets none and what it returns joins them. It's experimental.
- 2d80edd: A Segmented Control inside a Toolbar joins the toolbar's single tab stop like a Toggle Group, and a disabled toolbar or toolbar group disables it. Breaking: inside a toolbar, arrow keys now only move focus and no longer check the next item, and Enter checks the focused item instead of submitting the form. Check items there with Space, Enter or a press, or move the control out of the toolbar to keep the radio group keys.
- 240df49: In web components and Angular, a part's first render takes off the other half of an open or checked state from server HTML, like `data-checked` on a segmented control item that a value set as the control upgrades unchecks, so an element never shows both `data-checked` and `data-unchecked`, or both `data-open` and `data-closed`. Letting go of the element puts it back.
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

- 1f33f5e: A Checkbox's or Switch's `name`, `value` and `form` written as plain attributes stay off its button, so the form finds only the hidden input by that name.
- b5468c6: An element with two parts keeps one `data-slot` from its first render. A toolbar button, toolbar input or tooltip trigger gives its slot to the other part, so `<button uiMenuTrigger uiToolbarButton>` stays `menu-trigger`, as in React.
- a96bc5e: Export `SelectSharedOptions`, `ComboboxSharedOptions` and `ListboxSharedOptions`, the options that don't depend on `multiple`, for a wrapper component's props. An interface can't extend `SelectOptions`, a union over `multiple`, and Vue's `defineProps` can't resolve it.
- b751b37: OTPInput passes `aria-busy`, `aria-required`, `aria-errormessage` and `aria-details` to its input, with its naming props, instead of to the root.
- Updated @ui-sdk/core to 0.1.0-beta.24

## 0.1.0-beta.23

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.23

## 0.1.0-beta.22

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.22

## 0.1.0-beta.21

### Minor Changes

- 868e338: `@ui-sdk/angular` brings every component to Angular 21 and 22, as directives you put on your own elements, like `<button uiTabsTab value="account">`. Options are signal inputs, a value binds with `[(value)]`, and each part's state is a signal you read from a template reference.

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.21
