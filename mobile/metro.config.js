// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const lucide = require('./plugins/babel-lucide-icons');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// Add parent directory to watchFolders so Metro can resolve shared code
config.watchFolders = [workspaceRoot];

// Update resolver to handle shared directory and fix module resolution
config.resolver = {
  ...config.resolver,
  unstable_enablePackageExports: true,
  nodeModulesPaths: [
    path.resolve(projectRoot, 'node_modules'),
    path.resolve(workspaceRoot, 'node_modules'),
  ],
  extraNodeModules: {
    '@shared': path.resolve(workspaceRoot, 'shared'),
  },
};

// The icon package does not export single icons, so per-icon imports from
// plugins/babel-lucide-icons.js are resolved to their files here.
const iconDir = path.join(lucide.lucideRoot(), 'dist/esm');
const upstreamResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith(lucide.PREFIX)) {
    return { type: 'sourceFile', filePath: path.join(iconDir, moduleName.slice(lucide.PREFIX.length)) };
  }
  return (upstreamResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
