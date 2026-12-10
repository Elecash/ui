/**
 * A module loaded the first time it's asked for, and read at once after
 * that, so code that needs it already loaded stays synchronous. A load that
 * fails is tried again by the next one. `preload` starts it ahead of use and
 * leaves a failure to the load that needs it.
 */
function lazily<Module>(load: () => Promise<Module>) {
  let loaded: Module | undefined
  let loading: Promise<Module> | undefined
  const lazy = {
    loaded: () => loaded,
    // The load under way, if any.
    pending: () => (loaded ? undefined : loading),
    load: () =>
      (loading ??= load().then(
        (module) => (loaded = module),
        (error) => {
          loading = undefined
          throw error
        }
      )),
    preload: () => void lazy.load().catch(() => {}),
  }
  return lazy
}

type Lazy<Module> = ReturnType<typeof lazily<Module>>

export { type Lazy, lazily }
