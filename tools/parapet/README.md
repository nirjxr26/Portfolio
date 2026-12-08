# Vendored Parapet

Snapshot of https://github.com/nirjxr26/parapet, vendored so CI can build the verifier with a stable Rust toolchain without a separate checkout.

## Syncing upstream changes

1. Copy Cargo.toml, Cargo.lock, LICENSE, and src/main.rs from the upstream repository at the chosen revision.
2. Record the upstream revision in the commit message.
3. Run cargo test --manifest-path tools/parapet/Cargo.toml.
4. Run npm run build and npm run verify:site.

Prefer fixing bugs upstream first, then re-vendoring, so this snapshot does not drift.
