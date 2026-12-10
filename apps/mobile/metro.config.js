const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');


const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Monorepo: watch the whole workspace and resolve hoisted dependencies from both roots.
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];
config.resolver.unstable_enableSymlinks = true;

// Tək React nüsxəsi: kökdə hoist olunmuş paketlər (məs. expo-font) başqa `react` kopyasını tapmasın
// ("Cannot read properties of null (reading 'useState')" — iki React xətası).
const SINGLETONS = new Set(['react', 'react-dom', 'react-native', 'react-native-web']);
const appAnchor = path.join(projectRoot, 'package.json');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const pkg = moduleName.startsWith('@') ? moduleName.split('/').slice(0, 2).join('/') : moduleName.split('/')[0];
  if (SINGLETONS.has(pkg)) {
    return context.resolveRequest({ ...context, originModulePath: appAnchor }, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
