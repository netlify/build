import { fileURLToPath, pathToFileURL } from 'url'

import { FunctionBundlingUserError } from '../../../../utils/error.js'
import { isFile } from '../../../../utils/fs.js'

import { getErrorInfo, getTypeScriptPath, type Import } from './local_files.js'

/**
 * Fails the build when a static import names a relative path that isn't a
 * file, since Node.js would fail to load it.
 */
export const checkRelativeImports = async ({
  imports,
  name,
  path,
}: {
  imports: Import[]
  name: string
  path: string
}) => {
  const parentURL = pathToFileURL(path)

  for (const { d: dynamicStart, n: specifier } of imports) {
    // A failed dynamic import is an error the code can handle, so we only check
    // static imports and exports.
    if (dynamicStart !== -1 || specifier === undefined) {
      continue
    }

    // We look for the exact path. Node.js doesn't add a file extension or look
    // for an index file, even though NFT does.
    const importedPath = fileURLToPath(new URL(specifier, parentURL))

    // We make one exception, which TypeScript makes too. An import of
    // `./file.js` can point to `./file.ts`.
    const typeScriptPath = getTypeScriptPath(importedPath)

    if ((await isFile(importedPath)) || (typeScriptPath !== undefined && (await isFile(typeScriptPath)))) {
      continue
    }

    throw new FunctionBundlingUserError(
      `Cannot find '${specifier}', imported from ${path}. Relative imports need the full path of the file, including its extension.`,
      getErrorInfo(name),
    )
  }
}
