#!/usr/bin/env node
/**
 * Finds Reanimated worklets that call a plain JavaScript function.
 *
 * Worklets (useAnimatedStyle, gesture handlers, animation callbacks) run on
 * the UI thread. Calling a function without the 'worklet' directive there
 * works in the web preview but throws on a phone, and in Expo Go or a release
 * build that error closes the app without reaching the Metro log.
 *
 * Usage: npm run check-worklets
 */
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const fromPreset = createRequire(require.resolve('babel-preset-expo/package.json'));
const babel = fromPreset('@babel/core');

const SOURCE_DIRS = ['app', 'components', 'constants', 'content', 'hooks', 'lib', '../shared'];
const WORKLET_LIBRARIES = ['react-native-reanimated', 'react-native-worklets'];
const USES_WORKLETS = /react-native-reanimated|react-native-worklets|react-native-gesture-handler|['"]worklet['"]/;

function listSources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : listSources(file);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [file] : [];
  });
}

function parse(file, text) {
  return ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}

function walk(node, visit) {
  visit(node);
  ts.forEachChild(node, (child) => walk(child, visit));
}

function hasWorkletDirective(fn) {
  const first = fn && fn.body && ts.isBlock(fn.body) ? fn.body.statements[0] : undefined;
  return !!first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === 'worklet';
}

/** Names of functions in a file that carry the 'worklet' directive. */
function declaredWorklets(source) {
  const names = new Set();
  walk(source, (node) => {
    if (ts.isFunctionDeclaration(node) && node.name && hasWorkletDirective(node)) names.add(node.name.text);
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && hasWorkletDirective(node.initializer)) {
      names.add(node.name.text);
    }
  });
  return names;
}

function resolveImport(from, specifier) {
  let base;
  if (specifier.startsWith('.')) base = path.resolve(path.dirname(from), specifier);
  else if (specifier.startsWith('@/')) base = path.join(root, specifier.slice(2));
  else if (specifier.startsWith('@shared/')) base = path.join(root, '../shared', specifier.slice(8));
  else return null;
  return ['.ts', '.tsx', '/index.ts', '/index.tsx'].map((ext) => base + ext).find((file) => fs.existsSync(file)) || null;
}

/** Local name -> whether that import can run on the UI thread. */
function importedWorklets(file, source) {
  const imports = new Map();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.importClause) continue;
    const specifier = statement.moduleSpecifier.text;
    const { name, namedBindings } = statement.importClause;
    const target = resolveImport(file, specifier);
    const available = target ? declaredWorklets(parse(target, fs.readFileSync(target, 'utf8'))) : new Set();
    const library = WORKLET_LIBRARIES.includes(specifier);
    if (name) imports.set(name.text, library);
    if (namedBindings && ts.isNamedImports(namedBindings)) {
      for (const element of namedBindings.elements) {
        imports.set(element.name.text, library || available.has((element.propertyName || element.name).text));
      }
    }
  }
  return imports;
}

/** Source of every worklet the Babel plugin generates for a native build. */
function compiledWorklets(file) {
  const { ast } = babel.transformFileSync(file, {
    cwd: root,
    root,
    ast: true,
    code: false,
    caller: { name: 'metro', platform: 'ios', isDev: false, supportsStaticESM: false },
  });
  const worklets = [];
  babel.traverse(ast, {
    VariableDeclarator({ node }) {
      if (!/_worklet_\d+_init_data$/.test(node.id.name || '') || node.init?.type !== 'ObjectExpression') return;
      const code = node.init.properties.find((property) => property.key.name === 'code');
      if (code) worklets.push(code.value.value);
    },
  });
  return worklets;
}

/** Captured functions that a compiled worklet calls directly. */
function capturedCalls(code) {
  const source = parse('worklet.ts', code);
  const fn = source.statements[0].expression.expression;
  const captured = new Set();
  const called = new Set();
  walk(fn, (node) => {
    if (ts.isVariableDeclaration(node) && ts.isArrayBindingPattern(node.name) && node.initializer?.getText() === 'this.__closure') {
      for (const element of node.name.elements) captured.add(element.name.getText());
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && captured.has(node.expression.text)) {
      called.add(node.expression.text);
    }
  });
  return { name: fn.name?.text ?? 'worklet', called: [...called] };
}

const problems = [];
let checked = 0;

for (const file of SOURCE_DIRS.flatMap((dir) => listSources(path.join(root, dir)))) {
  const text = fs.readFileSync(file, 'utf8');
  if (!USES_WORKLETS.test(text)) continue;
  const source = parse(file, text);
  const local = declaredWorklets(source);
  const imports = importedWorklets(file, source);
  for (const code of compiledWorklets(file)) {
    checked += 1;
    const { name, called } = capturedCalls(code);
    for (const callee of called) {
      if (local.has(callee) || imports.get(callee)) continue;
      problems.push(`${path.relative(root, file)}: ${name} calls ${callee}(), which is not a worklet`);
    }
  }
}

if (checked === 0) {
  console.error('No worklets found. The output of the worklets Babel plugin may have changed.');
  process.exit(1);
}
if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error("\nCompute the value outside the worklet, add 'worklet' to the function, or call it with scheduleOnRN().");
  process.exit(1);
}
console.log(`Checked ${checked} worklets: no plain JavaScript calls on the UI thread.`);
