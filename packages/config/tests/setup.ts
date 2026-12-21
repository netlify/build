// Options fall back to these, so the environment the tests run in, such as a Netlify build, would otherwise change
// their results.
const NETLIFY_VARIABLES = [
  'BRANCH',
  'BUILD_ID',
  'CONTEXT',
  'DEPLOY_ID',
  'EXTENSION_API_BASE_URL',
  'NETLIFY_API_HOST',
  'NETLIFY_AUTH_TOKEN',
  'NETLIFY_BUILD_DEBUG',
  'NETLIFY_SITE_ID',
  'NETLIFY_SKEW_PROTECTION_TOKEN',
]

for (const name of NETLIFY_VARIABLES) {
  Reflect.deleteProperty(process.env, name)
}
