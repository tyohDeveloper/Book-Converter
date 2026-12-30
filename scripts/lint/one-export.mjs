// C-6 (BL-2): a module exports at most one value. Type exports do not count.
// Rule text: engineering-standards 1.9.4.0, standards/coding-core.md, C-6.
const isType = (node) =>
  node.exportKind === "type" ||
  /^TS(Interface|TypeAlias)Declaration$/.test(node.declaration?.type ?? "");

function countValues(node) {
  if (isType(node)) return 0;
  if (node.declaration?.type === "VariableDeclaration") {
    return node.declaration.declarations.length;
  }
  if (node.declaration) return 1;
  return node.specifiers.filter(({ exportKind }) => exportKind !== "type")
    .length;
}

export const oneExport = {
  meta: { type: "problem", schema: [] },
  create(context) {
    let count = 0;
    return {
      ExportNamedDeclaration(node) {
        if (node.source) {
          context.report({ node, message: "TS-7: no re-exports" });
        }
        count += countValues(node);
        if (count > 1) {
          context.report({ node, message: "C-6: one value export per file" });
        }
      },
      ExportAllDeclaration(node) {
        context.report({ node, message: "TS-7: no re-exports" });
      },
      ExportDefaultDeclaration(node) {
        context.report({ node, message: "TS-3: no default exports" });
      },
    };
  },
};
