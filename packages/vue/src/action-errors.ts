import { isPromise } from "@ui-sdk/core/renderer"
import { ErrorCodes, getCurrentInstance, handleError } from "vue"

type Action = (...args: never[]) => unknown

// An action is a prop, so core gets its Promise and keeps a rejection in the
// part's state. Vue reports what a listener fails with, so this reports it too.
// `caught` is for an action core also catches a throw of. Call in `setup`.
function useReported(caught = false) {
  const instance = getCurrentInstance()
  const report = (error: unknown) =>
    handleError(error, instance, ErrorCodes.COMPONENT_EVENT_HANDLER, false)
  const wrappers = new WeakMap<Action, Action>()
  return <Handler extends Action | undefined>(handler: Handler) => {
    if (!handler) {
      return handler
    }
    let wrapper = wrappers.get(handler)
    if (!wrapper) {
      wrapper = (...args) => {
        let result: unknown
        try {
          result = handler(...args)
        } catch (error) {
          if (caught) {
            report(error)
          }
          throw error
        }
        if (!isPromise(result)) {
          return result
        }
        // One `then` for a lazy thenable, like a query builder's, which runs on each.
        const promise = Promise.resolve(result)
        promise.then(undefined, report)
        return promise
      }
      wrappers.set(handler, wrapper)
    }
    return wrapper as Handler
  }
}

export { useReported }
