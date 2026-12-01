# React 19, Framework Portability, Docs Host (Next.js 15) & Bug Detection Guide

## 1. Framework-Agnostic Registry Components (Critical)

Registry components (`registry/new-york/micto/*`, `registry/new-york/inertia/*`, `registry/new-york/hooks/*`) are distributed as portable React source code for **any React framework or bundler** (Vite, Laravel + Inertia.js, React Router/Remix, Astro React islands, Next.js).

- **Zero `next/*` Imports in `registry/new-york/**`**: Never import `next/link`, `next/image`, `next/navigation`, `next/router`, or `next/font` inside registry components, hooks, or demos meant to mirror consumer usage.
- **Portable Navigation & Media**: Use native `<a>` / `<button>` / `<img>` or accept injectable components/callbacks (e.g., `LinkComponent`, `onPageChange`, `onNavigate`) so consumers can plug in Inertia `<Link>`, React Router `<Link>`, or Next.js `<Link>`.
- **Portable `"use client";` Directive**: Include `"use client";` on line 1 of interactive registry components so they work seamlessly in RSC frameworks (like Next.js) while remaining a harmless no-op string literal in Vite/SPA/Inertia builds.
- **SSR & Browser-Safe Guards**: Components may run in both client-only SPAs (Vite) and SSR-enabled apps (Next.js, Inertia SSR, Remix). Guard `window`, `document`, and `localStorage` access (`typeof window !== "undefined"` or inside `useEffect`).

## 2. Next.js 15 Standards (Landing Page & Docs Site Only)

Next.js 15 (`app/**`, `components/docs-*`, `lib/get-code.ts`) is **exclusively the sample landing page and documentation host** — apply Next.js-specific patterns only here, never inside `registry/new-york/**`:

- **Server Components by Default**: Keep docs pages (`app/docs/**/page.tsx`), layouts, and Shiki highlighting (`lib/get-code.ts`) on the server. Push `"use client";` down to interactive docs chrome and component previews.
- **Avoid Server/Client Leaks**: `lib/get-code.ts` uses Node `fs` and `shiki` — never import it from any `"use client"` file.
- **Parallel Async Work in RSC**: When highlighting multiple code snippets in a docs page, prefer `Promise.all([highlightCode(a), highlightCode(b)])` instead of sequential `await` waterfalls.
- **Standalone Build Safety**: `next.config.ts` sets `output: "standalone"`. Keep runtime `fs` reads in `lib/get-code.ts` guarded with `/*turbopackIgnore: true*/` and fallback error safety.
- **Hydration Determinism**: Never render non-deterministic `Date.now()`, `Math.random()`, or unguarded `localStorage` values during initial SSR render.

## 3. React 19 & Optimization Patterns

- **TanStack Table v8 + React Compiler**: Include `"use no memo";` right below `"use client";` in components calling `useReactTable()` (as in `registry/new-york/micto/data-table.tsx`) so React Compiler memoization does not break TanStack's mutable table instance.
- **Stable Context Values**: Always wrap context provider `value` objects in `React.useMemo(...)` (for example, `ActivityTimelineContext` and `TimelineItemContext` should memoize `{ orientation }` and `{ status, isLast }`).
- **Hoist Static Constants**: Keep default arrays/objects (`DEFAULT_SORTING = []`), lookup tables (`DENSITY_CELL`), and static regexes outside component bodies so references stay stable across renders.
- **Pre-Compile Dynamic Patterns**: When matching wildcards or filters repeatedly (e.g. `PermissionProvider`), pre-compile `RegExp` objects inside `useMemo` instead of compiling inside render or `Array.some`.
- **Ref-Backed Event Callbacks**: When an effect or memoized handler needs the latest callback/state without resetting timers or recreating handlers on every render, store the latest value in a ref (pattern in `data-table.tsx`).
- **Avoid Per-Item Provider Duplication**: Do not mount a new `<TooltipProvider>` inside `.map()` loops (note: `app/layout.tsx` already mounts a root `<TooltipProvider>`, or wrap once at the component root).

## 4. Inertia.js v3 Integration Rules

- **Framework-Agnostic Optional Coupling**: Components in `registry/new-york/inertia/` and `registry/new-york/hooks/` may integrate with `@inertiajs/react`, while core `registry/new-york/micto/` components must remain usable in plain React/Vite/Next.js without requiring `@inertiajs/react`.
- **Type Shared Props Safely**: Define explicit interfaces + runtime narrowing for `usePage().props` (e.g., `auth?.user`, `permissions`, `roles`) instead of `usePage().props as any`.
- **Preserve UX State on Navigation**: For pagination and table filter visits in Inertia, default to `preserveState` and `preserveScroll`, and normalize absolute Laravel pagination URLs into relative paths before passing `href`.

## 5. Bug Detection & Code Audit Checklist

Run this checklist whenever reviewing a PR or auditing an existing component:

### Framework Portability, Directives & SSR
- [ ] Zero `next/*` imports anywhere inside `registry/new-york/**` (components work in Vite, Inertia, Remix, Next.js, etc.).
- [ ] Zero `@inertiajs/*` imports inside core `registry/new-york/micto/**` components.
- [ ] Every interactive file using hooks, context, or DOM events has `"use client";` on line 1 (safe no-op in SPA/Vite, required for RSC hosts).
- [ ] No `localStorage` / `window` / `document` access runs unconditionally during SSR (causes `ReferenceError` in Next.js or Inertia SSR).
- [ ] `localStorage` / `JSON.parse` reads are validated with Zod (`safeParse`) and wrapped in `try/catch`.

### Async, Timers & Memory Leaks
- [ ] Every `setTimeout`, `setInterval`, `addEventListener`, `ResizeObserver`, `IntersectionObserver`, and `URL.createObjectURL` is cleaned up in `useEffect` return functions (and revoked when files are removed/unmounted).
- [ ] Async callbacks (`onConfirm`, `onUpload`, search handlers) guard against stale responses and unmounted state updates, and handle rejected promises so ESLint `no-floating-promises` / `no-misused-promises` pass.

### State & Edge Cases
- [ ] Filtering/searching or toggling trashed views resets pagination to page 1 (avoiding empty out-of-range pages).
- [ ] Server pagination + row selection recommends/supports `getRowId` so selections do not collide by array index across pages.
- [ ] Empty arrays (`[]`), `0`, `null`, `undefined`, single-page datasets, and very long strings (`truncate` / `break-words` / `min-w-0`) are handled cleanly.
- [ ] Keys in `.map()` use stable unique IDs (not array indices when items can reorder, insert, or delete).

### Accessibility & Keyboard UX
- [ ] Clickable non-button elements (`<div onClick>` / `<tr onClick>`) are either semantic `<button>`/`<a>` or have `role`, `tabIndex`, and `Enter`/`Space` keyboard handling.
- [ ] Disabled links/items set `aria-disabled="true"` and `tabIndex={-1}` (not just `pointer-events-none`).
- [ ] Icon-only buttons include `aria-label` or `<span className="sr-only">`.
- [ ] Modals, popovers, dropdowns, and comboboxes trap focus and close on `Escape` (use Radix UI primitives from `@/components/ui/*`).

### Registry Integrity
- [ ] JSDoc `@title`, `@description`, `@categories` exist at the top of the registry file.
- [ ] All internal imports use `@/` aliases so `scripts/registry-fresh.ts` extracts `registryDependencies` accurately.
- [ ] `pnpm registry:fresh --all`, `pnpm exec tsc --noEmit`, and `pnpm lint` all exit `0`.
