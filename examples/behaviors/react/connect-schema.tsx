import * as React from "react"
import {
  announce,
  createChange,
  createConnect,
  createRovingFocus,
  css,
  definePrimitive,
  live,
  spatialMove,
  type ConnectDraft,
} from "@ui-sdk/core"
import { KeyRound, X } from "lucide-react"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const tables: Record<
  string,
  {
    x: number
    y: number
    width: number
    side: "left" | "right"
    columns: { name: string; type: string; primary?: boolean }[]
  }
> = {
  orders: {
    x: 2,
    y: 56,
    width: 42,
    side: "right",
    columns: [
      { name: "id", type: "uuid", primary: true },
      { name: "customer_id", type: "uuid" },
      { name: "product_id", type: "uuid" },
      { name: "quantity", type: "int" },
      { name: "placed_at", type: "date" },
    ],
  },
  customers: {
    x: 60,
    y: 12,
    width: 38,
    side: "left",
    columns: [
      { name: "id", type: "uuid", primary: true },
      { name: "name", type: "text" },
      { name: "email", type: "text" },
    ],
  },
  products: {
    x: 60,
    y: 156,
    width: 38,
    side: "left",
    columns: [
      { name: "id", type: "uuid", primary: true },
      { name: "title", type: "text" },
      { name: "price", type: "decimal" },
    ],
  },
}

const row = { header: 32, height: 28, bend: 8 }

const canvasHeight = 288

type Relation = { from: string; to: string }

type SchemaState = {
  relations: Relation[]
  focused: string | null
  relating: ConnectDraft | null
}

function columnOf(key: string) {
  const [table, name] = key.split(".")
  const index = tables[table].columns.findIndex(
    (column) => column.name === name
  )
  return { table, index, ...tables[table].columns[index] }
}

function named(key: string) {
  const [table, name] = key.split(".")
  return `${name} in ${table}`
}

function portAt(key: string) {
  const { table, index } = columnOf(key)
  const { x, y, width, side } = tables[table]
  return {
    x: side === "right" ? x + width : x,
    y: y + row.header + index * row.height + row.height / 2,
    bend: side === "right" ? row.bend : -row.bend,
  }
}

function curve(
  from: { x: number; y: number; bend: number },
  to: { x: number; y: number; bend?: number }
) {
  return `M${from.x},${from.y} C${from.x + from.bend},${from.y} ${to.x + (to.bend ?? 0)},${to.y} ${to.x},${to.y}`
}

function along(
  from: { x: number; y: number; bend: number },
  to: { x: number; y: number; bend: number },
  t: number
) {
  const u = 1 - t
  return {
    x:
      u ** 3 * from.x +
      3 * u * u * t * (from.x + from.bend) +
      3 * u * t * t * (to.x + to.bend) +
      t ** 3 * to.x,
    y: (u ** 3 + 3 * u * u * t) * from.y + (3 * u * t * t + t ** 3) * to.y,
  }
}

const schema = definePrimitive({
  name: "schema",
  state: (): SchemaState => ({
    relations: [{ from: "orders.customer_id", to: "customers.id" }],
    focused: null,
    relating: null,
  }),
  live: ["relating"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const relationOf = (a: string, b: string) =>
      columnOf(a).primary ? { from: b, to: a } : { from: a, to: b }
    const connect = createConnect<SchemaState>(context, {
      slot: "port",
      draft: "relating",
      canConnect: (a, b) => {
        const from = columnOf(a)
        const to = columnOf(b)
        const relation = relationOf(a, b)
        return (
          from.table !== to.table &&
          from.type === to.type &&
          !from.primary !== !to.primary &&
          !store
            .get()
            .relations.some(
              (other) =>
                other.from === relation.from && other.to === relation.to
            )
        )
      },
      point: (clientX, clientY) => {
        const box = context.element("canvas")!.getBoundingClientRect()
        return {
          x: Math.min(
            100,
            Math.max(0, ((clientX - box.left) / box.width) * 100)
          ),
          y: Math.min(canvasHeight, Math.max(0, clientY - box.top)),
        }
      },
      label: named,
      connect: (a, b, details) => {
        const relation = relationOf(a, b)
        const rest = store
          .get()
          .relations.filter((other) => other.from !== relation.from)
        return change("relations", [...rest, relation], details)
      },
    })
    const drop = (from: string) => {
      const { relations } = store.get()
      if (!relations.some((relation) => relation.from === from)) {
        return
      }
      const rest = relations.filter((relation) => relation.from !== from)
      if (change("relations", rest, { reason: "drop" })) {
        announce(`${named(from)} no longer references another table.`)
      }
    }
    const spatial = spatialMove()
    const roving = createRovingFocus<SchemaState, { value: string }>(context, {
      slot: "column",
      key: "focused",
      move: (event, item) =>
        spatial(event, item) ??
        (event.key.startsWith("Arrow") ? item.from.key : undefined),
    })
    return {
      roving,
      connect,
      columnKeydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if (connect.keydown(event)) {
          return
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          if (!connect.start(key)) {
            announce(`No column can relate to ${named(key)}.`)
          }
        } else if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault()
          drop(key)
        } else {
          roving.keydown(event, el)
        }
      },
      columnBlur() {
        if (store.get().relating?.keyboard) {
          connect.cancel()
        }
      },
      dropFrom(from: string) {
        drop(from)
        roving.focus(from)
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { relations: Relation[] }>({
      state: (state) => ({ relations: state.relations }),
      attrs: () => ({ role: "group" }),
    }),
    canvas: slot({
      attrs: () => ({ style: "position:relative" }),
    }),
    table: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { key }) => {
        const table = tables[key]
        return {
          role: "group",
          "aria-label": `${key} table`,
          style: css({
            position: "absolute",
            left: `${table.x}%`,
            top: `${table.y}px`,
            width: `${table.width}%`,
          }),
        }
      },
    }),
    column: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const column = columnOf(part.key)
        const references = state.relations.find(
          (relation) => relation.from === part.key
        )
        const referencedBy = state.relations
          .filter((relation) => relation.to === part.key)
          .map((relation) => relation.from)
        return {
          role: "button",
          "aria-label": `${column.name}, ${column.type}`,
          "aria-description": `${
            column.primary
              ? `Primary key.${referencedBy.length ? ` Referenced by ${referencedBy.map(named).join(", ")}.` : ""}`
              : references
                ? `References ${named(references.to)}.`
                : ""
          } Enter relates it to another column.`.trim(),
          tabindex: part.api.roving.tabIndex(state, part),
        }
      },
      live: live<SchemaState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-connect": api.connect.role(state, key),
        })
      ),
      on: {
        keydown: (event, { el, api, key }) =>
          api.columnKeydown(event, el!, key),
        blur: (_event, { api }) => api.columnBlur(),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    port: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { key }) => ({
        "aria-hidden": "true",
        "data-side": tables[columnOf(key).table].side,
        style: "touch-action:none",
      }),
      live: live<SchemaState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-connect": api.connect.role(state, key),
        })
      ),
      on: {
        pointerdown: (event, { el, api, key }) =>
          api.connect.pointerdown(event, key, el!),
      },
    }),
    relation: slot<{ value: string; to: string }>({
      props: { value: "string", to: "string" },
      attrs: (_state, { key, props }) => ({
        d: curve(portAt(key), portAt(props.to)),
      }),
    }),
    draft: slot({
      live: live<SchemaState, any, object>((state) => {
        const draft = state.relating
        if (!draft) {
          return { d: "" }
        }
        return {
          d: curve(portAt(draft.from), draft.to ? portAt(draft.to) : draft),
        }
      }),
    }),
    drop: slot<{ value: string; to: string }>({
      props: { value: "string", to: "string" },
      attrs: (_state, { key, props }) => {
        const at = along(portAt(key), portAt(props.to), 0.3)
        return {
          type: "button",
          "aria-label": `Remove the relation from ${named(key)} to ${named(props.to)}`,
          style: css({
            position: "absolute",
            left: `${at.x}%`,
            top: `${at.y}px`,
          }),
        }
      },
      press: ({ api, key }) => api.dropFrom(key),
    }),
  }),
})

const parts = createParts(schema, {
  root: "div",
  canvas: "div",
  table: "div",
  column: "div",
  port: "span",
  draft: "path",
})

const Schema = parts.Root

const SchemaCanvas = parts.Canvas

const SchemaTable = parts.Table

const SchemaColumn = parts.Column

const SchemaPort = parts.Port

const SchemaDraft = parts.Draft

function SchemaRelation({
  relation,
  ...props
}: { relation: Relation } & PartProps<"path">) {
  return usePart(
    schema,
    "relation",
    { value: relation.from, to: relation.to },
    props,
    "path"
  )
}

function SchemaDrop({
  relation,
  ...props
}: { relation: Relation } & PartProps<"button">) {
  return usePart(
    schema,
    "drop",
    { value: relation.from, to: relation.to },
    props,
    "button"
  )
}

function Example() {
  return (
    <Schema aria-label="Store database">
      {({ relations }) => (
        <SchemaCanvas>
          <svg
            data-slot="schema-relations"
            viewBox={`0 0 100 ${canvasHeight}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {relations.map((relation) => (
              <SchemaRelation key={relation.from} relation={relation} />
            ))}
            <SchemaDraft />
          </svg>
          {Object.entries(tables).map(([name, table]) => (
            <SchemaTable key={name} value={name}>
              <div data-slot="schema-name">{name}</div>
              {table.columns.map((column) => (
                <SchemaColumn
                  key={column.name}
                  value={`${name}.${column.name}`}
                >
                  {column.primary && <KeyRound aria-hidden="true" />}
                  <span>{column.name}</span>
                  <span data-slot="hint">{column.type}</span>
                  <SchemaPort value={`${name}.${column.name}`} />
                </SchemaColumn>
              ))}
            </SchemaTable>
          ))}
          {relations.map((relation) => (
            <SchemaDrop key={relation.from} relation={relation}>
              <X aria-hidden="true" />
            </SchemaDrop>
          ))}
        </SchemaCanvas>
      )}
    </Schema>
  )
}

export { Example }
