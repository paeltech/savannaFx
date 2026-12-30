/**
 * Rewrites `import { House } from 'lucide-react-native'` to import that one
 * icon file. Metro does not tree-shake the package's barrel, which would
 * otherwise bundle every icon.
 */
const fs = require('fs');
const path = require('path');

const PACKAGE = 'lucide-react-native';
const PREFIX = `${PACKAGE}/dist/esm/`;

let icons;

function lucideRoot() {
  const entry = require.resolve(PACKAGE, { paths: [path.resolve(__dirname, '..')] });
  return entry.slice(0, entry.lastIndexOf(`${path.sep}dist${path.sep}`));
}

function loadIcons() {
  if (icons) return icons;
  icons = new Map();
  try {
    const barrel = fs.readFileSync(path.join(lucideRoot(), 'dist/esm/lucide-react-native.js'), 'utf8');
    for (const [, names, file] of barrel.matchAll(/export \{([^}]+)\} from '\.\/([^']+)'/g)) {
      for (const [, name] of names.matchAll(/default as (\w+)/g)) icons.set(name, PREFIX + file);
    }
  } catch {
    // Unknown layout: leave imports alone.
  }
  return icons;
}

module.exports = function lucideIcons({ types: t }) {
  return {
    name: 'lucide-icons',
    visitor: {
      ImportDeclaration(p) {
        const { node } = p;
        if (node.source.value !== PACKAGE || node.importKind === 'type') return;
        const map = loadIcons();
        const kept = [];
        const rewritten = [];
        for (const spec of node.specifiers) {
          const file = t.isImportSpecifier(spec) && spec.importKind !== 'type' ? map.get(spec.imported.name) : undefined;
          if (file) rewritten.push(t.importDeclaration([t.importDefaultSpecifier(t.identifier(spec.local.name))], t.stringLiteral(file)));
          else kept.push(spec);
        }
        if (rewritten.length === 0) return;
        if (kept.length > 0) {
          node.specifiers = kept;
          p.insertAfter(rewritten);
        } else {
          p.replaceWithMultiple(rewritten);
        }
      },
    },
  };
};

module.exports.PREFIX = PREFIX;
module.exports.lucideRoot = lucideRoot;
