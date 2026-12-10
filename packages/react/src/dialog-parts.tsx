import type {
  AlertDialogController,
  dialog as dialogPrimitive,
  DialogBackdropState,
  DialogCloseProps,
  DialogCloseState,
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
import type { Primitive } from "@ui-sdk/core"
import * as React from "react"
import {
  Connected,
  renderPopup,
  useOwnContainer,
  usePopupContainer,
  useControllerEntry,
  type PopupContainer,
} from "./popup"
import {
  createParts,
  HandleScope,
  renderElement,
  useHandle,
  useNearest,
  usePart,
  usePrimitive,
  type PartProps,
  type PrimitiveHandle,
  type RenderProp,
} from "./use-primitive"

type TriggerPartProps = Omit<
  PartProps<"button", DialogTriggerState>,
  "value" | "defaultValue" | "onChange"
> &
  Omit<DialogTriggerProps, "controller">
type ContentPartProps<Payload = unknown> = PartProps<
  "div",
  DialogContentState<Payload>
> &
  DialogContentProps
type ClosePartProps = Omit<
  PartProps<"button", DialogCloseState>,
  "value" | "action"
> &
  DialogCloseProps
type ShortcutPartProps = PartProps<"span", DialogShortcutState> &
  DialogShortcutProps

// The trigger a Shortcut part sits in, which may be outside its dialog, and its shortcut.
const TriggerContext = React.createContext<{ shortcut?: string } | null>(null)

const text = (state: DialogShortcutState) => state.text

type UseViewport = <State>(
  popup: PrimitiveHandle<Primitive>,
  render?: RenderProp<State>
) => RenderProp<State> | undefined

// Dialog and AlertDialog render the same parts over their own primitive.
// `useViewport` renders the viewport around the content, for a dialog that can present as a sheet.
function dialogParts(
  primitive: typeof dialogPrimitive,
  name: string,
  useViewport: UseViewport = (_, render) => render
) {
  const parts = createParts(primitive, {
    title: "h2",
    description: "p",
    close: "button",
    trigger: "button",
  })
  // Where the popup renders. Set on the root or the content.
  const ContainerContext = React.createContext<PopupContainer>(undefined)
  // The dialog of the viewport the app placed, whose content renders inside as it is.
  const ViewportContext = React.createContext<unknown>(null)

  function Root({
    children,
    container,
    ...options
  }: DialogOptions & { children?: React.ReactNode }) {
    const handle = usePrimitive(primitive, options)
    useControllerEntry(options.controller, handle)
    return (
      <HandleScope handle={handle}>
        <ContainerContext.Provider value={container}>
          {children}
        </ContainerContext.Provider>
      </HandleScope>
    )
  }

  function Trigger({
    controller,
    ...props
  }: TriggerPartProps & {
    controller?: DialogController<any, any> | AlertDialogController<any, any>
  }) {
    const {
      disabled,
      focusableWhenDisabled,
      payload: _,
      shortcut,
      render,
      ...rest
    } = props
    // Until the dialog it names mounts, a trigger outside the dialog is a plain button.
    const unconnected = () =>
      renderElement(
        "button",
        {
          type: "button",
          disabled: disabled && !focusableWhenDisabled,
          "aria-disabled": (disabled && focusableWhenDisabled) || undefined,
          ...rest,
        },
        render,
        {
          open: false,
          disabled: !!disabled,
        }
      )
    return (
      <TriggerContext.Provider value={{ shortcut }}>
        <Connected
          primitive={primitive}
          controller={controller}
          fallback={unconnected}
        >
          <parts.Trigger {...props} />
        </Connected>
      </TriggerContext.Provider>
    )
  }

  function Backdrop(props: PartProps<"div", DialogBackdropState>) {
    const target = usePopupContainer(React.useContext(ContainerContext))
    const element = usePart(primitive, "backdrop", {}, props)
    return element && renderPopup(element, target)
  }

  function Viewport({
    keepMounted,
    ...props
  }: PartProps<"div", DialogViewportState> & DialogViewportProps) {
    const handle = useHandle(primitive)
    const target = usePopupContainer(React.useContext(ContainerContext))
    const element = usePart(
      handle,
      "viewport",
      { placed: true, keepMounted },
      props
    )
    return (
      element && (
        <ViewportContext.Provider value={handle}>
          {renderPopup(element, target)}
        </ViewportContext.Provider>
      )
    )
  }

  function Content<Payload = unknown>({
    initialFocus,
    finalFocus,
    keepMounted,
    inline,
    container,
    render,
    ...props
  }: ContentPartProps<Payload>) {
    const handle = useHandle(primitive)
    const target = usePopupContainer(
      useOwnContainer(container, ContainerContext)
    )
    const withViewport = useViewport(handle, render)
    const placed = React.useContext(ViewportContext) === handle
    // The payload's type is the app's, from `Payload`; the part hands its state on as it is.
    const partProps = {
      ...props,
      render: placed ? render : withViewport,
    } as ContentPartProps
    const element = usePart(
      handle,
      "content",
      {
        initialFocus,
        finalFocus,
        keepMounted,
        inline,
        // Core warns that it does nothing in a viewport.
        container: placed ? container : undefined,
      },
      partProps
    )
    return (
      element && (inline || placed ? element : renderPopup(element, target))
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

function dialogShortcut(primitive: typeof dialogPrimitive, name: string) {
  function ShortcutPart({
    inherited,
    shortcut,
    children = text,
    ...props
  }: ShortcutPartProps & { inherited?: string }) {
    return usePart(
      primitive,
      "shortcut",
      { shortcut: shortcut ?? inherited },
      { ...props, children },
      "span"
    )
  }

  return function Shortcut(props: ShortcutPartProps) {
    const trigger = React.useContext(TriggerContext)
    if (useNearest(primitive)) {
      return <ShortcutPart inherited={trigger?.shortcut} {...props} />
    }
    // Inside a trigger whose dialog hasn't mounted yet, there's no shortcut to show.
    if (trigger) {
      return null
    }
    throw new Error(`${name} parts must be used inside <${name}>.`)
  }
}

export {
  type ClosePartProps,
  type ContentPartProps,
  dialogParts,
  dialogShortcut,
  type ShortcutPartProps,
  type TriggerPartProps,
}
