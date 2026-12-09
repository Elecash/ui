type Node = {
  type: string
  lang?: string | null
  value?: string
  children?: Node[]
}

// Shiki's vue grammar reads a snippet with no SFC block as custom blocks, so it
// colors the outer tag and leaves everything nested inside it plain.
function remarkVueTemplate() {
  return (tree: Node) => {
    const visit = (node: Node) => {
      if (
        node.type === "code" &&
        node.lang === "vue" &&
        !/^<(?:template|script|style)\b/m.test(node.value ?? "")
      ) {
        node.lang = "vue-html"
      }
      node.children?.forEach(visit)
    }
    visit(tree)
  }
}

export { remarkVueTemplate }
