import {
  button as buttonPrimitive,
  type ButtonActionDetails,
} from "@ui-sdk/core/button"
import { isPromise } from "@ui-sdk/core/renderer"
import { defineComponent, type PropType } from "vue"
import { useReported } from "./action-errors"
import { withElement } from "./create-parts"
import {
  optionalBoolean,
  partListeners,
  usePart,
  usePrimitive,
  type PartSlots,
} from "./use-primitive"

type Click = (event: MouseEvent, details: ButtonActionDetails) => unknown

/**
 * A button, or a link or any element that acts as one through the `render` slot.
 * @stable
 */
const Button = withElement(
  "button",
  defineComponent({
    name: "Button",
    inheritAttrs: false,
    props: {
      disabled: optionalBoolean,
      focusableWhenDisabled: optionalBoolean,
      type: String as PropType<"button" | "submit" | "reset">,
      pendingAnnouncement: String,
      debug: optionalBoolean,
      // `@click="save"` binds here, so the button gets the handler's Promise and
      // stays pending until it settles. Beside a slot's `v-bind="props"`, Vue
      // merges both listeners into an array.
      onClick: [Function, Array] as PropType<Click | Click[]>,
    },
    slots: Object as PartSlots<typeof buttonPrimitive, "root">,
    setup(props) {
      const reported = useReported(true)
      const button = usePrimitive(buttonPrimitive, () => ({
        disabled: props.disabled,
        focusableWhenDisabled: props.focusableWhenDisabled,
        type: props.type,
        pendingAnnouncement: props.pendingAnnouncement,
        debug: props.debug,
        action(event, details) {
          const handlers = [props.onClick ?? []].flat()
          const thrown: unknown[] = []
          // Like Vue's listeners, one that throws doesn't stop the next.
          const run = (fn: Click) => {
            try {
              return reported(fn)(event as MouseEvent, details)
            } catch (error) {
              thrown.push(error)
            }
          }
          const results = handlers
            .filter((fn) => !partListeners.has(fn))
            .map(run)
          handlers.filter((fn) => partListeners.has(fn)).forEach(run)
          if (thrown.length) {
            throw thrown[0]
          }
          // A popup's `open()` isn't a wait, so it keeps the button idle.
          const waits = results.filter(isPromise)
          if (waits.length < 2) {
            return waits[0] ?? results[0]
          }
          // Pending until every wait settles, then failed with the first error.
          return Promise.allSettled(waits).then((settled) => {
            for (const result of settled) {
              if (result.status === "rejected") {
                throw result.reason
              }
            }
          })
        },
      }))
      return usePart(button, "root", undefined, undefined, "button")
    },
  })
)

export { Button }

export type {
  ButtonActionDetails,
  ButtonApi,
  ButtonOptions,
  ButtonPrimitive,
  ButtonState,
} from "@ui-sdk/core/button"
