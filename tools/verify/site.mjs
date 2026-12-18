import { execFileSync } from "node:child_process"
import path from "node:path"

const manifestPath = path.resolve(import.meta.dirname, "..", "parapet", "Cargo.toml")
const distPath = path.resolve(import.meta.dirname, "../..", "dist")

try {
  execFileSync(
    "cargo",
    ["run", "--quiet", "--manifest-path", manifestPath, "--", distPath, ...process.argv.slice(2)],
    {
      stdio: "inherit",
      env: process.env,
    },
  )
} catch {
  process.exit(1)
}
