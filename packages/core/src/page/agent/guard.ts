import type { ChangeSource } from "../../foundation/kernel/details"
import type { AgentStep, createAgent } from "./agent"

// Keying the original act method preserves the guard through object spreads and reactive proxies.
const guardedActions = new WeakMap<
  object,
  (
    steps: AgentStep[],
    guard: () => boolean,
    source: ChangeSource
  ) => ReturnType<ReturnType<typeof createAgent>["act"]>
>()

// The tab or section the bridge opens to look behind and closes again after.
// A change a callback makes meanwhile to anything else stays.
let looking: string | undefined
const withLook = <T>(ref: string, run: () => T) => {
  const outer = looking
  looking = ref
  try {
    return run()
  } finally {
    looking = outer
  }
}
const isLooking = (ref: string) => looking === ref

export { guardedActions, isLooking, withLook }
