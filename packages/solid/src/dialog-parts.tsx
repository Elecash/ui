import type {
  AlertDialogController,
  dialog as dialogPrimitive,
  DialogBackdropState,
  DialogContentProps,
  DialogContentState,
  DialogController,
  DialogOptions,
  DialogShortcutProps,
  DialogShortcutState,
  DialogTriggerProps,
  DialogTriggerState,
  DialogViewportProps,
  DialogViewportState,
} from "@ui-sdk/core/dialog"
import type { JSX } from "@solidjs/web"
import {
  createContext,
  createUniqueId,
  merge,
  omit,
  Show,
  useContext,
} from "solid-js"
import {
  noContainer,
  popupPart,
  providesContainer,
  resolvePopupContainer,
  useControllerEntry,
  useControllerTarget,
  usePopupContainer,
  type PopupContainer,
  type sheetViewport,
} from "./popup"
import {
  createParts,
  mayHaveProp,
  providePrimitive,
  renderStatic,
  rootScope,
  useNearest,
  usePart,
  usePrimitive,
  type PartProps,
  type PrimitiveHandle,
} from "./use-primitive"

type DialogContextValue = PrimitiveHandle<typeof dialogPrimitive>

type TriggerPartProps = Omit<
  PartProps<"button", DialogTriggerState>,
  "value" | "onChange"
> &
  Omit<DialogTriggerProps, "controller">
type ContentPartProps<Payload = unknown> = PartProps<
  "div",
  DialogContentState<Payload>
> &
  DialogContentProps
type ShortcutPartProps = PartProps<"span", DialogShortcutState> &
  DialogShortcutProps

// The trigger a Shortcut part sits in: its shortcut, and the dialog it opens. A trigger
// connected through a controller sits outside the dialog, so its dialog comes from here.
const TriggerContext = createContext<{
  shortcut: () => string | undefined
  dialog: () => DialogContextValue | undefined
} | null>(null)

// Dialog and AlertDialog render the same parts over their own primitive.
// `viewport` renders the viewport around the content, for a dialog that can present as a sheet.
function createDialogParts(
  primitive: typeof dialogPrimitive,
  name: string,
  viewport?: typeof sheetViewport
) {
  const parts = createParts(primitive, {
    title: "h2",
    description: "p",
    close: "button",
  })
  // The dialog, for the parts that may find it through a controller or render in a popup.
  const Context = createContext<DialogContextValue | null>(null)
  // Where the popup renders. Set on the root or the content.
  const ContainerContext = createContext<() => PopupContainer>(noContainer)
  // The dialog of the viewport the app placed, whose content renders inside as it is.
  const ViewportContext = createContext<DialogContextValue | null>(null)

  function useDialog() {
    const context = useContext(Context)
    if (!context) {
      throw new Error(`${name} parts must be used inside <${name}>.`)
    }
    return context
  }

  const Root = rootScope(function Root(
    props: DialogOptions & { children?: JSX.Element }
  ) {
    const options = omit(props, "children", "container")
    const dialog = usePrimitive(primitive, () => options)
    if (mayHaveProp(props, "controller")) {
      useControllerEntry(() => props.controller, dialog)
    }
    const hasContainer = providesContainer(props, ContainerContext)
    return providePrimitive(dialog, () => (
      <Context value={dialog}>
        {hasContainer ? (
          <ContainerContext value={() => props.container}>
            {props.children}
          </ContainerContext>
        ) : (
          props.children
        )}
      </Context>
    ))
  })

  function Trigger(
    props: TriggerPartProps & {
      controller?: DialogController<any, any> | AlertDialogController<any, any>
    }
  ) {
    const nearest = useContext(Context)
    const rest = omit(
      props,
      "disabled",
      "focusableWhenDisabled",
      "payload",
      "shortcut",
      "controller"
    )
    const triggerProps = (id: string) => () => ({
      id,
      disabled: props.disabled,
      focusableWhenDisabled: props.focusableWhenDisabled,
      payload: props.payload,
      shortcut: props.shortcut,
    })
    if (
      nearest &&
      !mayHaveProp(props, "controller") &&
      !mayHaveProp(props, "shortcut")
    ) {
      return usePart(
        nearest,
        "trigger",
        triggerProps(createUniqueId()),
        rest,
        "button"
      )
    }
    const dialog = useControllerTarget(() => props.controller, nearest)
    return (
      <TriggerContext value={{ shortcut: () => props.shortcut, dialog }}>
        <Show
          when={dialog()}
          keyed
          // Until the dialog it names mounts, a trigger outside the dialog is a plain button.
          fallback={renderStatic(
            "button",
            () => ({
              attrs: {},
              state: { open: false, disabled: !!props.disabled },
            }),
            merge(rest, {
              type: "button",
              get disabled() {
                return props.disabled && !props.focusableWhenDisabled
              },
              get "aria-disabled"() {
                return (
                  (props.disabled && props.focusableWhenDisabled) || undefined
                )
              },
            })
          )}
        >
          {(dialog) =>
            usePart(
              dialog,
              "trigger",
              triggerProps(createUniqueId()),
              rest,
              "button"
            )
          }
        </Show>
      </TriggerContext>
    )
  }

  function Backdrop(props: PartProps<"div", DialogBackdropState>) {
    const target = usePopupContainer(useContext(ContainerContext))
    return popupPart(useDialog(), "backdrop", () => ({}), props, target)
  }

  function Viewport(
    props: PartProps<"div", DialogViewportState> & DialogViewportProps
  ) {
    const dialog = useDialog()
    const target = usePopupContainer(useContext(ContainerContext))
    const viewport = () => ({ placed: true, keepMounted: props.keepMounted })
    const rest = omit(props, "keepMounted")
    return (
      <ViewportContext value={dialog}>
        {popupPart(dialog, "viewport", viewport, rest, target)}
      </ViewportContext>
    )
  }

  function Content<Payload = unknown>(props: ContentPartProps<Payload>) {
    const dialog = useDialog()
    const placed = useContext(ViewportContext) === dialog
    const target = resolvePopupContainer(props, useContext(ContainerContext))
    const content = () => ({
      initialFocus: props.initialFocus,
      finalFocus: props.finalFocus,
      keepMounted: props.keepMounted,
      inline: props.inline,
      // Core warns that it does nothing in a viewport.
      container: placed ? props.container : undefined,
    })
    const rest = omit(
      props,
      "initialFocus",
      "finalFocus",
      "keepMounted",
      "inline",
      "container"
    )
    return popupPart(
      dialog,
      "content",
      content,
      rest,
      target,
      placed ? undefined : viewport,
      () => placed || props.inline
    )
  }

  return {
    Root,
    Trigger,
    Backdrop,
    Viewport,
    Content,
    Title: parts.Title,
    Description: parts.Description,
    Close: parts.Close,
  }
}

function createDialogShortcut(primitive: typeof dialogPrimitive, name: string) {
  return function Shortcut(props: ShortcutPartProps) {
    const trigger = useContext(TriggerContext)
    const context = useNearest(primitive)
    if (!context && !trigger) {
      throw new Error(`${name} parts must be used inside <${name}>.`)
    }
    // A trigger outside the dialog finds it through its controller only once
    // mounted, so inside one whose dialog hasn't mounted yet, there's no
    // shortcut to show, as on the server.
    const dialog = () => context ?? trigger?.dialog()
    const shortcut = () => ({ shortcut: props.shortcut ?? trigger?.shortcut() })
    const rest = merge(omit(props, "shortcut"), {
      get children() {
        return props.children ?? ((state: DialogShortcutState) => state.text)
      },
    })
    return (
      <Show when={dialog()} keyed>
        {(dialog) => usePart(dialog, "shortcut", shortcut, rest, "span")}
      </Show>
    )
  }
}

export { createDialogParts, createDialogShortcut, type TriggerPartProps }
