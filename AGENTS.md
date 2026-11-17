<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Design system (Editorial Gazette)

The public UI follows a mid-century press aesthetic. The shadcn primitives in `src/components/ui/` are **already themed** — compose pages from them instead of hand-rolling panel markup.

- `Button` — square, 2px ink border, teletype uppercase label, 2px offset shadow that presses in on `active`. Variants: `default` (crimson fill), `outline`, `secondary`, `ghost`, `destructive`, `link`. Sizes: `xs`–`xl`, `icon-*`.
- `Card` — 2px ink frame + `press-shadow`. `CardTitle` renders grotesque uppercase, `CardDescription` italic press serif. Add `border-b`/`border-t` on `CardHeader`/`CardFooter` for the header/footer rules.
- `Badge` — square teletype chip. Variants: `default`, `secondary`, `destructive`, `outline`, `ghost`, `link`.
- `Input`, `Textarea`, `Select`, `InputGroup`, `Label`, `Checkbox`, `Switch`, `Tabs`, `Dialog`, `Sheet`, `Popover`, `Command`, `Tooltip` — ink borders, 0 radius, italic serif placeholders, grey/crimson focus rings.
- `CardEmptyState` — bordered dashed placeholder panel for empty lists.

Page-level tokens and utilities live in `app/globals.css`: `press-shadow-sm` (2px), `press-shadow` (3px), `press-shadow-heavy` (4px), `press-halftone`, `press-rule-double`, `font-grotesque`, `font-teletype`, `font-press-serif`, `text-2xs`, `animate-marquee`, plus a local `placeholder:` variant.

