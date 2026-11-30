---
title: "Hello, again"
description: "A clean slate for writing that stays readable."
pubDate: 2026-11-30
tags: ["notes"]
---

This is the first post in the rewrite. The page ships as plain HTML. No framework runtime, no hydration, no client-side JavaScript.

## Why this stack

Content is the product. Astro renders Markdown to static HTML and leaves the browser alone. CSS is plain and token-based, so the design stays minimal without a utility framework.

```rust
fn main() {
    println!("TX-02 for code");
}
```

Rust tools from the old site can be added back only where they earn their place: Markdown compilation, link checks, and CSP verification.
