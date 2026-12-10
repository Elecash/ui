# Web components expert: decisions

What's already decided about `@ui-sdk/web`, and what's known and open. The expert never re-raises a **Settled** item as a finding.

Last reviewed: PRs 86 to 92 (2026-10-30, the audit fixes), 158 and 159 (2026-11-01, follow-ups to 89 and 90), and 160 and 161 (2026-11-01, the focus trap fixes), and 175 to 186 (2026-11-02, the pre-launch audit fixes), and 213 (2026-11-03, field control ids on the server), and 214 (2026-11-03, the toast motion fix), and 218 (2026-11-04, the examples and docs review: textarea submitShortcut, token-input custom render, toast swipe from unselectable text, navigation-menu link timing, web shared-element data-slot), and 243 to 249 (2026-11-05, the new components: Label, Segmented Control, Rating, color, Color Picker, image, Image Cropper), and 241 (2026-11-05, date input and time input), and 321 (2026-11-09, `web.css`, the drop-in stylesheet), and 326 (2026-11-09, button attributes before bind), and the Timeline branch (2026-11-10, a timeline of dated events), and the Waterfall branch (2026-11-10, the new component), and the bindRepeat branch (2026-11-11, press-and-hold repeat), and the scroll picker branch (2026-11-11, `bindScrollPicker` and Listbox's `keepInView`), and the server references branch (2026-11-16, Collapsible, Progress, Meter and Timeline references before bind), and the drawer open branch (2026-11-18, a drawer styles and lays out its content once as it opens), and 890 (2026-11-19, the Customize a Behavior guide and its `core/rating-keys` example), and the agent steps branch (2026-11-20, an agent's step finds its component behind closed tabs, sections and pages; 2026-11-24, a long list's items by page, and a call's shape and numbers checked before a step runs), and the agent subscribe branch (2026-11-26, `agent.subscribe` leaves out a change to a hidden component), and the faster parts branch (2026-11-26, sleeping closed root menus, shared id observer, Solid direct part elements and per-instance subscriptions), and the agent changed nothing branch (2026-11-29, an agent's step that changed nothing fails), and the action source branch (2026-12-02, Menu, Command and Tree actions hear how they were chosen), and the nested popup places branch (2026-12-02, a nested popup without a trigger stacks above its parent when either renders into a container), and the lazy popup code branch (2026-12-10, the code that shows a popup loads once one is on the page).

## Settled

- **An agent's `values` lists fields in hidden panels.** Panels stay mounted with `hidden`, so a field on a closed tab reads its real value there, the way other frameworks' remembered fields do, and an agent checks work a later step left without another call. `snapshot` leaves them out.
- **Server references point at the part a component expects.** Until the root or trigger binds, an open Collapsible points at its panel, a Progress or Meter at its label and a Timeline item at its title, so server HTML names them. A part left out dangles until binding drops it; accname falls back to `aria-label` meanwhile (#517, #524, #506).
- **Light DOM.** The elements render into the user's light DOM; inside a user's shadow root the hiding rules are adopted into that root.
- **Every attribute option reflects as a property**, by the built-ins' rules: default-off booleans by presence, default-on as `"true"`/`"false"`, text as written, rich data property-only.
- **Events don't bubble**; listen with `{ capture: true }`. Public events are `composed`.
- **Form component dropped.**
- **`createParts`, like every adapter**. It defines an element per part and returns their classes, `Root` and one per part in Pascal case, `undefined` on the server. `definePart` is internal, for the package's own components.
- **Button parts wrap a written `<button>`**. A custom element can't be a native button and Safari has no customized built-ins, so the package never creates the button for the user.
- **State set from script fires no events**. A live property or state attribute commits quietly, like a native input's `value`, so a page that renders state back never hears its own write. The `api`, people and agents still fire events.
- **The instance is private.** An owner element's public surface is `api`, the controller's methods, plus its attribute and live properties. The primitive instance lives in a module-private `WeakMap` that the package's modules read through `instanceOf(el)`, and a custom root's `render(el, instance)` receives it.
- **`web.js` loads by tag, from the folder beside it**, and imports each component once. A failed download isn't tried again: the browser keeps a failed module for its URL, so only a new URL could retry it, and that would load a second copy of shared code. (PR 25, 2026-10-29)
- **The docs site serves each deploy's own build** as `<version>-g<commit>` until releases are published, so `/web@0.js` works before anything is on npm. An exact version from a commit build lasts until the next deploy.
- **CSP nonce**: a page sets it with `<meta property="csp-nonce" nonce="…">`. A tag with no nonce switches injected styles to constructed sheets, and the page declares `@layer ui-sdk;` first. (Chosen for PR 17, 2026-10-28.)
- **Popups flip to the opposite side only**, never to a perpendicular one.
- **`tests/specs/position.spec.ts` runs once per engine**, on `react` in Chromium and `web` elsewhere: the placement math is core's and doesn't depend on the framework.
- **`value` reads `null` for a microtask after append** while the first tab already shows as selected through the claim. It catches up once the tabs bind, in the same task.
- **A half-typed date reads `null`.** Writing `null` back leaves its segments, so a controlled value can't empty them; `clear()` does. Same in every framework.

- **`web.css` lets parts inherit the page's font.** `--ui-font-sans` is a token a page opts into on `body`; parts never set `font-family` themselves, except `code` and `kbd`, which use `--ui-font-mono`.
- **`web.css` colors follow the page's `color-scheme` through `light-dark()`.** Builds that rewrite `light-dark()` (Lightning CSS in Next and Vite) read the `--lightningcss-light`/`--lightningcss-dark` defaults `web.css` sets, so they fall back to light unless the build also processes a `color-scheme`.
- **Button-like parts render `type`, `disabled` and `aria-disabled` together until they bind**, and no role, so server HTML is right for a `<button>` and an `<a>`. On an `<a>` or `<span>`, `type` and `disabled` are invalid but inert until then, and a disabled link still navigates before hydration, since only script can stop the click. Before bind they don't write `tabindex`, so a web component's author tabindex survives the first pass (PR 326, 2026-11-09).
- **Timeline's server markup holds the tab stop on the first event**, not the current one, until it hydrates. An earlier item can't know a later item is current, so a claim can't move it there without leaving some lists with no stop; the docs say so.
- **A timeline part's define comment names raw tags,** like every other web define comment; the `<time>` one is in backticks.
- `<ui-waterfall>`, like `<ui-tree>`, decides between its generated rows and the page's own only when a property is set, so rows written after `items` add to the generated ones.

## Known and open (don't report again, check whether fixed)

- **An agent's section names don't cross shadow roots or follow slots.** `sectionsOf` and a name's place, like `"Email > Deploy failures"`, walk the light tree, so look-alikes inside a user's shadow root aren't told apart by section, the same gap as `pressedText` (the agent steps branch).
- **An author's `aria-controls` on an open Collapsible with no panel part is erased.** The trigger guesses `-panel` before bind and the guess replaces it; settling removes the attribute without putting the author's back. Restoring a found reference on removal changes a core rule, so it waits.
- An option named after a native element member gets no reflecting property, and jsdom-only tests don't show it (Listbox's picker option was renamed `keepInView` for this). A manifest check against browser element members would catch it.
- **Before the elements upgrade, closed popup content and inactive panels show inline**, then collapse. Writing `hidden` on content parts avoids it; the popover and menu `basic` examples don't (PR 321).
- **Core's popover reset (`resetPopoverStyles`) is written to the document only**, so a popup in a user's shadow root keeps the browser's `[popover]` styles for anything the page doesn't set. `web.css` now resets its backdrops itself (PR 321).
- **`@ui-sdk/web` ships `browser/web.css` but doesn't export `./web.css`**; bundler users import it from `@ui-sdk/core` (PR 321).

- **`<ui-trigger-menu>`'s `editor`** has no accessor, so setting it after the menu connects does nothing until it reconnects.
- **`<ui-otp-input>`'s `input-mode`** can't reflect: every element has `inputMode`.
- **Text options read `undefined`**, not the default, without the attribute.
- **No element interface** for drawer, slider, field, number input and progress.
- **Typed JSX** for React, Vue and Svelte consumers.
- **Focus inside shadow roots**: a popover in a closed root dismisses on inside presses and Escape drops focus to `body`; a modal popup's Tab loop wraps around stops in open shadow roots and slots at its ends, in composed order, but not in closed roots (probed 2026-10-28 and 2026-11-01 in Chromium, changed 2026-11-16).
- **Payload types**: a popup content's payload type is asserted by the user, not tied to the controller's type.
- **Clicking a `<ui-field-label>`** checks its checkbox or radio but doesn't focus it.
- **No-bundler pages can't reach the package's functions** (`toast()`, `confirm()`, the controllers, `createParts`): the browser files are side-effect entries with no exports. Needs a URL for an importable build.
- **A closed shadow root, or one attached after its host was scanned**, is invisible to `web.js`. Load the component's own file there.
- **Listed component files can mix releases** across a release boundary: each `web@0/<entry>.js` follows its own redirect. `web.js` doesn't, since it imports from one release.
- **A `disabled` on the `<button>` inside a Number Input step part** is read once per button; toggling it on the same button later does nothing.
- **A popup stays shown when its anchor is clipped by a scroll container.** A marker like `data-anchor-hidden` is a public API and waits on discussion.
- **An anchor moved by the Web Animations API** is followed by positioning's 500ms slow check, not on the next frame.
- **A trigger slotted into a closed shadow root's scroller** waits for the slow check: `assignedSlot` is `null` there, so positioning can't find that root.
- **`el.autoHighlight` reads `undefined` without the attribute**, not `false`, since its schema parses `"always"` and the boolean fallback no longer applies (PR 88).
- **A popup mounted open and bound again later**, like by a late menubar's `rebind()`, still has `opener` `"initial"` and would take whatever has focus then as its opener (suspected, PR 87).
- **An owner whose `id` is set or changed after it connects** isn't found by `for` parts, and renaming it away leaves them bound. A native label's `for` and `popovertarget` resolve at use time.
- **Tabs with panels before the list** (a bottom tab bar) render the first tab selected and no panel on the server. A panel renders before its tab has props, so it can't tell it's the one shown. It appears once the tabs bind.
- **A value change restored by Escape has no `detail.event`**, like the `querychange` before it: a popup's close carries no event to `revertQuery`.
- **A number input moved from one field to another** leaves the first field's label `for` on the moved input until that field finds a new control.
- **A submit shortcut also submits a read-only `<ui-textarea>`.**
- **Holding Enter submits on every key repeat** with a submit shortcut: it doesn't skip `event.repeat`.
- **`submit-shortcut="enter"` leaves phones no way to add a line**: a soft keyboard has no Shift+Enter, and the textarea sets no `enterkeyhint`.
- **`pressedText` doesn't see `user-select: none` across a shadow root**: it walks `parentElement`, which stops at the root, so a toast in one doesn't swipe from text its host makes unselectable.
- **`ui-token-input` gets no `disabled` or `data-disabled` from a disabled field**, though its editor does.
- **Date input segments** removed by a page morph stay gone until the locale or the clock changes.
- **A rating filled after it connects has no stars.** `createElement("ui-rating")`, appended, then given its `<template>` renders once at connect and never sees the template. Rare; a fix would watch `childList` for a `:scope > template`.
- **A label for a Color Picker with no text input focuses nothing.** `activateControl` focuses a group's first input. Same in every framework; focusing the area thumb would be more useful.
- **Timeline items have no description or feed position before hydration.** `aria-describedby`, `aria-posinset` and `aria-setsize` are live attributes written once the parts bind. `aria-labelledby` renders on the server, pointing at the title id until the root binds.
- `<ui-waterfall>` walks its subtree for axes and empty ticks on every store change, arrow keys included. Unmeasured on a fully rendered 10,000-row trace.
- An open drawer moved in the page leaves the top layer with the pointer driver (still open, no longer modal) and closes with the scroll-snap driver. Seen 2026-11-18, older than the drawer open branch.
- Custom elements upgrade in document order, so an outer popup usually binds before a nested one. The `renderedAt` call in `#move` only matters when the nested element's definition loads first, and no spec covers that order yet.
- **A popup shows once core's popup code has loaded.** It loads with `import()` from a trigger's bind, and content that binds first stays hidden until it's in. An app's own test that asserts right after a press sees the content hidden, unless it awaits `settle()` from `@ui-sdk/core/testing` or a `findBy` query. A public preload for a test setup is asked on the pull request.
- No unit test in `packages/web/test` runs without the popup code preloaded, so the wait in `popup.bind` is covered for custom elements only by `popup.loading.spec.ts`.

## Revisit

- `ownInput` in `image-cropper.ts` repeats `own("input")` in `color-picker.ts`; one helper next to `ownButton` in `define-element.ts` could serve both.
