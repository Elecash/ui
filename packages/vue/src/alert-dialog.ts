import type { dialog as dialogPrimitive } from "@ui-sdk/core/dialog"
// From its own module, so an app with only alert dialogs doesn't carry Dialog's presentation.
import { alertDialog as alertDialogPrimitive } from "@ui-sdk/core/alert-dialog"
import {
  defineAlertDialogRoot,
  defineDialogParts,
  defineDialogShortcut,
} from "./dialog-parts"

// The alert dialog's slots and state are the dialog's. Only its options are narrower.
const alertParts = defineDialogParts(
  alertDialogPrimitive as unknown as typeof dialogPrimitive,
  "AlertDialog"
)

/**
 * A modal dialog that interrupts the user with something important and waits for an answer.
 * It takes none of the props only Dialog has, like `modal`.
 * @stable
 */
const AlertDialog = /* @__PURE__ */ defineAlertDialogRoot(
  alertDialogPrimitive as unknown as typeof dialogPrimitive,
  "AlertDialog",
  alertParts.ContainerKey
)
/**
 * The button that opens the alert dialog. A trigger outside the alert dialog connects through `controller`.
 * @stable
 */
const AlertDialogTrigger = alertParts.Trigger
/**
 * A dim behind the alert dialog. Pressing it does nothing.
 * @stable
 */
const AlertDialogBackdrop = alertParts.Backdrop
/**
 * The alert dialog itself, with the `alertdialog` role, named by its title. Put the title, the description
 * and the buttons that answer it inside.
 * @stable
 */
const AlertDialogContent = alertParts.Content
/**
 * The alert dialog's title, which names it. A level 2 heading by default.
 * @stable
 */
const AlertDialogTitle = alertParts.Title
/**
 * Describes the alert dialog while it's rendered. A paragraph by default.
 * @stable
 */
const AlertDialogDescription = alertParts.Description
/**
 * A button that closes the alert dialog, like Cancel or Delete. An `action` runs first, and a Promise it
 * returns keeps the alert dialog open until it settles.
 * @stable
 */
const AlertDialogClose = alertParts.Close
/**
 * Shows a trigger's shortcut inside the trigger.
 * @stable
 */
const AlertDialogShortcut = /* @__PURE__ */ defineDialogShortcut(
  alertDialogPrimitive as unknown as typeof dialogPrimitive,
  "AlertDialog"
)

export {
  confirm,
  createAlertDialogController,
  createConfirm,
} from "@ui-sdk/core/alert-dialog"
export type {
  AlertDialogBackdropState,
  AlertDialogCloseActionDetails,
  AlertDialogCloseProps,
  AlertDialogCloseState,
  AlertDialogContentProps,
  AlertDialogContentState,
  AlertDialogController,
  AlertDialogOpenChangeReason,
  AlertDialogOptions,
  AlertDialogPayloadChangeReason,
  AlertDialogPrimitive,
  AlertDialogShortcutProps,
  AlertDialogShortcutState,
  AlertDialogTriggerProps,
  AlertDialogTriggerState,
  ConfirmEntry,
  ConfirmOptions,
} from "@ui-sdk/core/alert-dialog"

export {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogShortcut,
  AlertDialogTitle,
  AlertDialogTrigger,
}
