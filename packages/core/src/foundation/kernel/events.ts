/**
 * Adds a listener and returns what removes it.
 */
function on<Type extends keyof HTMLElementEventMap>(
  target: HTMLElement | Document | Window,
  type: Type,
  listener: (event: HTMLElementEventMap[Type]) => void,
  options?: AddEventListenerOptions
) {
  target.addEventListener(type, listener as EventListener, options)
  return () =>
    target.removeEventListener(type, listener as EventListener, options)
}

type DocumentListeners = {
  listeners: Set<(event: Event) => void>
  dispatch: (event: Event) => void
}

const documentListeners = new WeakMap<
  Document,
  Map<string, DocumentListeners>
>()

/**
 * Adds a listener to a document and returns what removes it, through one
 * listener per type and phase shared by every caller. Adding and removing a
 * listener looks through the others on the target, so a page of controls
 * that each add their own mounts and unmounts in quadratic time. Listeners
 * run in the order they were added, all where the first one was, so a
 * listener that must run after the page's own, to see it cancel, uses `on`.
 */
function onDocument<Type extends keyof DocumentEventMap>(
  doc: Document,
  type: Type,
  listener: (event: DocumentEventMap[Type]) => void,
  capture = false
) {
  let types = documentListeners.get(doc)
  if (!types) {
    documentListeners.set(doc, (types = new Map()))
  }
  const key = capture ? `${type} capture` : type
  let shared = types.get(key)
  if (!shared) {
    const listeners = new Set<(event: Event) => void>()
    shared = {
      listeners,
      // Like the browser's, a listener added while the event runs waits for
      // the next one, one removed is skipped, and one that throws stops none.
      dispatch: (event) => {
        for (const next of [...listeners]) {
          if (listeners.has(next)) {
            try {
              next(event)
            } catch (error) {
              // jsdom and Node have no reportError.
              if (typeof reportError === "function") {
                reportError(error)
              } else {
                setTimeout(() => {
                  throw error
                })
              }
            }
          }
        }
      },
    }
    types.set(key, shared)
    doc.addEventListener(type, shared.dispatch, capture)
  }
  const { listeners, dispatch } = shared
  const own = listener as (event: Event) => void
  listeners.add(own)
  return () => {
    listeners.delete(own)
    if (!listeners.size && types.get(key) === shared) {
      types.delete(key)
      doc.removeEventListener(type, dispatch, capture)
    }
  }
}

// What an `onSelect` handler receives when no DOM event is left to cancel, like
// for a shortcut or a controller's call. A real Event, so `target`, `timeStamp`
// and `preventDefault()` behave as on a click; Node has `Event` too.
const selectEvent = () => new Event("select", { cancelable: true })

/**
 * Whether an event belongs to an input method composing text, like Enter
 * choosing one of its candidates or an `input` event for a half-typed word, so
 * a handler leaves it alone. Safari ends a composition with `isComposing`
 * false, so key code 229 counts too. Takes a key or input event, from the DOM or React.
 * @experimental
 */
function isComposing(
  event:
    | { isComposing?: boolean; keyCode?: number }
    | { nativeEvent: Event | { isComposing?: boolean; keyCode?: number } }
) {
  // React types a change's native event as a plain Event, though it's an InputEvent with `isComposing`.
  const key = ("nativeEvent" in event ? event.nativeEvent : event) as {
    isComposing?: boolean
    keyCode?: number
  }
  return key.isComposing === true || key.keyCode === 229
}

// Whether a key lands in a field, which uses arrow, Home and paging keys to move its caret.
function isEditing(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  return (
    target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
  )
}

export { isComposing, isEditing, on, onDocument, selectEvent }
