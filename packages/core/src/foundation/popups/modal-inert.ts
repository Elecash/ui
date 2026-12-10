// What modal popups hold on the page, shared by every copy of ui-sdk on it.
// Apart from `modal.ts`, so asking whether a modal made an element inert, as
// a tab stop does, doesn't bundle the scroll lock.
const modalHolds = ((globalThis as Record<symbol, unknown>)[
  Symbol.for("ui-sdk.modal@2")
] ??= {
  holders: new WeakMap(),
  thaw: new WeakMap(),
  inert: new WeakMap(),
}) as {
  holders: WeakMap<Document, Set<object>>
  thaw: WeakMap<Document, () => void>
  inert: WeakMap<Element, number>
  watches?: WeakMap<Element, () => boolean>
}

// Whether a modal made `el` inert, which it takes back once it closes.
function inertByModal(el: Element) {
  return modalHolds.inert.has(el)
}

export { inertByModal, modalHolds }
