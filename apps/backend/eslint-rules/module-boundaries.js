import path from 'node:path';

/**
 * Modules talk to each other only through their public API (index.ts). Inside a module any file
 * may import any other; across modules only `<module>/index.js` is allowed.
 */
const MODULES_SEGMENT = `${path.sep}src${path.sep}modules${path.sep}`;

function moduleOf(filePath) {
  const index = filePath.indexOf(MODULES_SEGMENT);
  if (index === -1) return null;
  const rest = filePath.slice(index + MODULES_SEGMENT.length);
  const [name, ...inner] = rest.split(path.sep);
  return { root: filePath.slice(0, index + MODULES_SEGMENT.length) + name, name, inner };
}

export const moduleBoundaries = {
  meta: {
    type: 'problem',
    docs: { description: 'Import other modules only through their index.ts' },
    messages: {
      internal:
        "'{{target}}' is internal to the {{module}} module. Import it from '{{module}}/index.js' (add it to the public API if needed).",
    },
    schema: [],
  },
  create(context) {
    const filename = context.filename ?? context.getFilename();
    const from = moduleOf(filename);
    if (!from) return {};

    function check(node) {
      const source = node.source?.value;
      if (typeof source !== 'string' || !source.startsWith('.')) return;

      const target = moduleOf(path.resolve(path.dirname(filename), source));
      if (!target || target.name === from.name) return;
      if (target.inner.length === 1 && target.inner[0] === 'index.js') return;

      context.report({
        node: node.source,
        messageId: 'internal',
        data: { target: source, module: target.name },
      });
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};

export default { rules: { 'module-boundaries': moduleBoundaries } };
