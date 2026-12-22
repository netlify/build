import { basename, dirname } from 'path'

import { fdir } from 'fdir'

import { logInstallFunctionDependencies } from '../log/messages/install.js'

import { installDependencies } from './main.js'

// Install dependencies of Netlify Functions
export const installFunctionDependencies = async function (functionsSrc, isLocal) {
  const packagePaths = await getPackagePaths(functionsSrc)
  if (packagePaths.length === 0) {
    return
  }

  logInstallFunctionDependencies()

  const packageRoots = packagePaths.map(getPackageRoot)
  await Promise.all(packageRoots.map((packageRoot) => installDependencies({ packageRoot, isLocal })))
}

// Functions can be either files or directories, so we need to check on two
// depth levels
const getPackagePaths = function (functionsSrc) {
  return new fdir()
    .withFullPaths()
    .withMaxDepth(1)
    .withSymlinks({ resolvePaths: false })
    .filter((path) => basename(path) === 'package.json')
    .crawl(functionsSrc)
    .withPromise()
}

const getPackageRoot = function (packagePath) {
  return dirname(packagePath)
}
