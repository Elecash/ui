import * as React from "react"
import {
  createChange,
  createInlineEdit,
  createRovingFocus,
  createTypeahead,
  definePrimitive,
  isTypeaheadKey,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  FileArchiveIcon,
  FileIcon,
  FileImageIcon,
  FileMusicIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderOpenIcon,
} from "lucide-react"

const folder = [
  { id: "notes", name: "Meeting notes.txt", modified: "Today", size: "4 KB" },
  { id: "plan", name: "Garden plan.pdf", modified: "Today", size: "1.2 MB" },
  { id: "porch", name: "Porch at dusk.jpg", modified: "Mon", size: "3.8 MB" },
  { id: "seeds", name: "Seed order.csv", modified: "Mon", size: "18 KB" },
  { id: "demo", name: "Kitchen demo.mp3", modified: "Sep 12", size: "6.1 MB" },
  { id: "drafts", name: "Old drafts.zip", modified: "Aug 30", size: "22 MB" },
]

type Upload = (typeof folder)[number]

type UploadsState = {
  files: Upload[]
  focused: string | null
  editing: string | null
  error: string | null
}

const icons: Record<string, typeof FileIcon> = {
  txt: FileTextIcon,
  pdf: FileTextIcon,
  jpg: FileImageIcon,
  png: FileImageIcon,
  csv: FileSpreadsheetIcon,
  mp3: FileMusicIcon,
  zip: FileArchiveIcon,
}

const iconFor = (name: string) =>
  icons[name.split(".").pop()!.toLowerCase()] ?? FileIcon

const uploads = definePrimitive({
  name: "uploads",
  state: (): UploadsState => ({
    files: folder,
    focused: null,
    editing: null,
    error: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<UploadsState, { value: string }>(context, {
      slot: "file",
      key: "focused",
    })
    const typeahead = createTypeahead()
    const edit = createInlineEdit<UploadsState>(context, {
      key: "editing",
      value: (id) => store.get().files.find((file) => file.id === id)!.name,
      commit: (id, text, details) => {
        const name = text.trim()
        const files = store.get().files
        const taken = files.some(
          (file) =>
            file.id !== id && file.name.toLowerCase() === name.toLowerCase()
        )
        if (!name || taken) {
          store.set({
            error: name
              ? `There's already a file named ${name}.`
              : "A file needs a name.",
          })
          return false
        }
        return change(
          "files",
          files.map((file) => (file.id === id ? { ...file, name } : file)),
          details
        )
      },
    })
    return {
      roving,
      edit,
      keydown(event: KeyboardEvent, el: HTMLElement, id: string) {
        if (event.key === "Enter" || event.key === "F2") {
          edit.keydown(event, id)
          return
        }
        if (roving.keydown(event, el) || !isTypeaheadKey(event)) {
          return
        }
        event.preventDefault()
        const files = store.get().files
        const index = typeahead(
          event.key,
          files.map((file) => file.name),
          files.findIndex((file) => file.id === id)
        )
        if (index !== -1) {
          roving.focus(files[index].id)
        }
      },
      bindInput(input: HTMLInputElement) {
        store.set({ error: null })
        const unbind = edit.bindInput(input)
        const dot = input.value.lastIndexOf(".")
        if (dot > 0) {
          input.setSelectionRange(0, dot)
        }
        return unbind
      },
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "group" }) }),
    list: slot({ attrs: () => ({ role: "list" }) }),
    file: slot<
      { value: string },
      { name: string; editing: boolean; error: string | null }
    >({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      state: (state, { key }) => ({
        name: state.files.find((file) => file.id === key)!.name,
        editing: state.editing === key,
        error: state.editing === key ? state.error : null,
      }),
      attrs: (state, part) => ({
        role: "listitem",
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      on: {
        keydown: (event, { el, api, key }) =>
          event.target === el && api.keydown(event, el!, key),
        dblclick: (event, { api, key }) => api.edit.dblclick(event, key),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    input: slot({
      attrs: (state) => ({
        "aria-label": "File name",
        "aria-invalid": state.error ? "true" : undefined,
        autocomplete: "off",
        spellcheck: "false",
      }),
      on: {
        keydown: (event, { api }) => api.edit.inputKeydown(event),
        input: (_event, { store }) => store.set({ error: null }),
        focusout: (event, { api }) =>
          api.edit.end("focus-out", event) || api.edit.cancel(),
      },
      bind: (el, { api }) => api.bindInput(el as HTMLInputElement),
    }),
  }),
})

const parts = createParts(uploads, {
  root: "div",
  list: "div",
  file: "div",
  input: "input",
})

const Uploads = parts.Root

const UploadsList = parts.List

const UploadsFile = parts.File

const UploadsInput = parts.Input

function Example() {
  return (
    <Uploads aria-label="Garden project">
      <div data-slot="uploads-header">
        <FolderOpenIcon aria-hidden="true" />
        <strong>Garden project</strong>
        <span data-slot="hint">{folder.length} files</span>
      </div>
      <UploadsList aria-label="Files">
        {folder.map((file) => (
          <UploadsFile key={file.id} value={file.id}>
            {({ name, editing, error }) => {
              const Icon = iconFor(name)
              return (
                <>
                  <Icon aria-hidden="true" />
                  {editing ? (
                    <UploadsInput />
                  ) : (
                    <span data-slot="uploads-name">{name}</span>
                  )}
                  <span data-slot="uploads-modified">{file.modified}</span>
                  <span data-slot="uploads-size">{file.size}</span>
                  {error && (
                    <span role="alert" data-slot="uploads-error">
                      {error}
                    </span>
                  )}
                </>
              )
            }}
          </UploadsFile>
        ))}
      </UploadsList>
    </Uploads>
  )
}

export { Example }
