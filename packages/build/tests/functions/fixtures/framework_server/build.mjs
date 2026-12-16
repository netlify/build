import { mkdir, writeFile } from "node:fs/promises"

await mkdir(".netlify/v2/server", { recursive: true })
await mkdir(".netlify/v1", { recursive: true })

await writeFile(
  ".netlify/v2/server/index.mjs",
  `export default async () => new Response("hello from the framework server")`,
)

await writeFile(".netlify/v1/config.json", JSON.stringify({ server: { timeout: 30 } }))
