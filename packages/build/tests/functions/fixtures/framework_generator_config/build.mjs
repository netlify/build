import { mkdir, writeFile } from "node:fs/promises"

await mkdir(".netlify/v1/server", { recursive: true })
await mkdir(".netlify/v1/functions", { recursive: true })

await writeFile(
  ".netlify/v1/server/index.mjs",
  `export default async () => new Response("hello from the framework server")`,
)

await writeFile(
  ".netlify/v1/functions/framework.mjs",
  `export default async () => new Response("hello from the framework function")
export const config = { path: "/framework" }`,
)

const config = {
  functions: {
    framework: { generator: "my-framework@1.0.0" },
  },
  server: {
    generator: "my-framework@1.0.0",
  },
}

await writeFile(".netlify/v1/config.json", JSON.stringify(config))
