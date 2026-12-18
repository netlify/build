/**
 * This shim makes calls to `require`, `__filename` and `__dirname` work when
 * bundling to ESM with esbuild. We add it as a banner, which esbuild doesn't
 * parse. So we keep the paths under private names, and `CJS_SHIM_DEFINE` points
 * the globals at them only where the user's code doesn't declare them itself.
 *
 * https://github.com/evanw/esbuild/pull/2067
 */
export const CJS_SHIM = `
import {createRequire as ___nfyCreateRequire} from "module";
import {fileURLToPath as ___nfyFileURLToPath} from "url";
import {dirname as ___nfyPathDirname} from "path";
let ___nfyFilename=___nfyFileURLToPath(import.meta.url);
let ___nfyDirname=___nfyPathDirname(___nfyFilename);
let require=___nfyCreateRequire(import.meta.url);
`

export const CJS_SHIM_DEFINE = {
  __dirname: '___nfyDirname',
  __filename: '___nfyFilename',
}
