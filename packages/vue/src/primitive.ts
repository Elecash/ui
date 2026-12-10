// Helpers for building custom parts on the same primitives the components use.
export { createParts, type Parts } from "./create-parts"
export { providePartAttributes } from "./part-attributes"
export {
  usePart,
  usePrimitive,
  type PartAttributes,
  type PartElement,
  type PartSlots,
  type PrimitiveHandle,
} from "./use-primitive"
