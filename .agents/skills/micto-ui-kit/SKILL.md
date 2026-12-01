---
name: micto-ui-kit
description: >-
  Use this skill when building, modifying, reviewing, optimizing, or debugging
  framework-agnostic React components, hooks, Inertia bridges, demos, or the
  Next.js landing page and documentation site in the MICTO UI Kit open-source
  registry (React 19, Tailwind CSS v4, shadcn/ui radix-vega, TanStack Table v8,
  Inertia.js v3, Next.js 15 docs host). Covers Registry-as-Code workflows,
  framework-agnostic component portability, design-system tokens,
  anti-AI-pattern code and UI guardrails, React/Next.js performance
  optimization, strict TypeScript coding standards, and bug detection.
---

# MICTO UI Kit Engineering Skill

Standards, workflows, and quality guardrails for contributing to **MICTO UI Kit** — an open-source, **framework-agnostic React** shadcn/ui registry built for Municipal Government (LGU) software (usable in Vite, Laravel + Inertia.js, React Router/Remix, Next.js, or any React app). **Next.js 15 is only the host app for the landing page and documentation site (`app/`).**

## 1. Architecture & Registry-as-Code Workflow

### Strict Scope Boundary: Registry vs. Docs Host

| Scope | Paths | Framework Rules |
| :---- | :---- | :-------------- |
| **Core Registry Components** | `registry/new-york/micto/*` | **100% framework-agnostic React.** Must work in Vite, Laravel/Inertia, Remix, Next.js, etc. **NEVER import `next/*` or `@inertiajs/*`.** |
| **Inertia Bridges & Hooks** | `registry/new-york/inertia/*`, `registry/new-york/hooks/*` | Standard React + optional/targeted `@inertiajs/react` (or injectable `LinkComponent`). **NEVER import `next/*`.** |
| **Docs & Landing Page Host** | `app/**`, `components/docs-*`, `lib/get-code.ts` | Next.js 15 App Router showcase & documentation site only. |

The registry is organized into three pillars:

| Pillar | Source Path | Local Bridge | Target on Consumer Install |
| :----- | :---------- | :----------- | :------------------------- |
| **Micto** | `registry/new-york/micto/<name>.tsx` | `components/micto/<name>.tsx` | `@components/micto/<name>.tsx` |
| **Inertia** | `registry/new-york/inertia/<name>.tsx` | `components/inertia/<name>.tsx` | `@components/inertia/<name>.tsx` |
| **Hooks** | `registry/new-york/hooks/<name>.ts(x)` | `hooks/<name>.ts(x)` | `@hooks/<name>.ts(x)` |

Supporting files for every public component:
- **Demo**: `registry/new-york/example/<name>-demo.tsx`
- **Docs Page**: `app/docs/components/<category>/<name>/page.tsx`
- **Generated Manifests**: `registry.json` and `public/r/<category>/<name>.json`

### Required Commands

- **Scaffold a new component** (always prefer over manual creation):
  ```bash
  pnpm add:component
  ```
- **Remove a component cleanly** (purges all 5 locations and syncs):
  ```bash
  pnpm remove:component --name=<slug-name> --force
  ```
- **Synchronize registry metadata & build distribution JSON** (mandatory after editing JSDoc, imports, or files):
  ```bash
  pnpm registry:fresh --all
  ```
- **Run component tests (Vitest + React Testing Library)**:
  ```bash
  pnpm test
  pnpm test:watch
  ```
- **Verify TypeScript, ESLint, tests, and production build**:
  ```bash
  pnpm exec tsc --noEmit && pnpm lint && pnpm test && pnpm build
  ```

### Mandatory JSDoc Header

Every registry source file MUST contain a JSDoc block with `@title`, `@description`, and `@categories` so `scripts/registry-fresh.ts` parses it reliably:

```tsx
"use client";

/**
 * @title Component Title
 * @description Concise, factual explanation of what the component does.
 * @categories react, component
 */
```

Rules for JSDoc & directives:
1. Keep `"use client";` on **line 1** whenever the file uses hooks, browser APIs, context, or event handlers (never omit it on interactive components or Inertia hooks, and never add it to pure Server Components).
2. Always leave a newline before the closing `*/` so `@categories` does not capture `*/`.
3. Add `@hidden true` inside the JSDoc block only when a registry item should be excluded from sidebar navigation.

## 2. Hard Repository Constraints

- **Framework-Agnostic Registry Components**: NEVER import `next/link`, `next/image`, `next/navigation`, `next/router`, `next/headers`, or any other `next/*` module inside `registry/new-york/**`. Use standard HTML elements (`<a>`, `<img>`), Radix primitives, or injectable link/navigation props (e.g. `LinkComponent`, `onNavigate`, `href`) so components work across Vite, Laravel Inertia, React Router, and Next.js. (Keep `"use client";` at the top of interactive registry files purely as a harmless directive for RSC-capable consumers.)
- **Path Aliases Only**: Always import project files via `@/` (`@/lib/utils`, `@/components/ui/*`, `@/components/micto/*`, `@/hooks/*`). Never use relative `../` imports across directories — `scripts/registry-fresh.ts` relies on `@/` prefixes to auto-detect `registryDependencies`.
- **Consumer-Safe Dependencies**: Any third-party package imported by a registry file must exist in `package.json` (`dependencies`). Keep dependencies minimal; prefer existing stack packages (`radix-ui`, `lucide-react`, `class-variance-authority`, `date-fns`, `zod`, `@tanstack/react-table`).
- **Local Bridge Purity**: Files in `components/micto/*.tsx` must stay single-line re-exports (`export * from "@/registry/new-york/micto/<name>";`). Never duplicate implementation logic in `components/micto/`.
- **Production Isolation**: `scripts/` is excluded from TypeScript/ESLint/Next.js builds. Never import from `scripts/` inside `app/`, `components/`, `registry/`, `hooks/`, or `lib/`.

## 3. Coding Standards (Strict TypeScript & ESLint)

This repo enforces strict `tsconfig.json` (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`) and type-aware ESLint (`@typescript-eslint/no-floating-promises`, `no-misused-promises`, `no-unused-vars`, `react-hooks/exhaustive-deps`).

- **Zero `any` in New or Edited Code**: Use `unknown` + Zod/type guards, generics (`<TData>`), or explicit interfaces. Avoid `as any` casts on Inertia `usePage().props` or user objects.
- **Guard Indexed Access**: Because `noUncheckedIndexedAccess` is enabled, handle `undefined` explicitly instead of using non-null assertions (`!`).
- **Explicit Async Handling**: Never leave promises floating (`void fn()` or `try/catch` with user-visible error state). Never pass an `async` callback directly where a synchronous event handler is expected without catching rejections.
- **Controlled & Uncontrolled Consistency**: Follow the single-source-of-truth pattern used in `data-table.tsx` (`const value = controlled ?? uncontrolled`) instead of mirroring props into state via `useEffect`.
- **Consistent Component API**: Accept `className?: string` merged via `cn()`, forward refs (`React.forwardRef` or React 19 `ref` prop with `displayName`), and prefer composable sub-components over boolean prop explosions.

## 4. Component Testing (Test-First Workflow)

All registry components are tested in a **framework-agnostic React environment** using **Vitest + React Testing Library + `@testing-library/user-event`**.

- **Location Convention**: Place tests under `tests/` mirroring the registry pillar (`tests/micto/<name>.test.tsx`, `tests/inertia/<name>.test.tsx`, `tests/hooks/<name>.test.ts(x)`). **Never place `*.test.*` files inside `registry/new-york/**`** because `scripts/registry-fresh.ts` scans all `.ts`/`.tsx` files there for registry publication.
- **Test-First (Red → Green → Refactor)**: When creating a new component, adding a prop/behavior, or fixing a bug, write a failing test in `tests/` first, confirm it fails for the right reason, implement the minimal change, and re-run `pnpm test`.
- **What Every Component Test Covers**:
  1. Accessible rendering and semantic queries (`getByRole`, `getByLabelText`, `getByText`).
  2. Real user & keyboard interactions via `userEvent.setup()` (`click`, `type`, `keyboard`).
  3. Controlled/uncontrolled state, callback invocations, and edge cases (empty arrays, disabled/last-item states, custom render slots).
  4. Portability check: imports from `@/components/<pillar>/<name>` and runs cleanly in Vitest without any Next.js runtime.

## 5. Detailed References (Load When Relevant)

Read the focused reference guides in this skill folder when working on those areas:

- **Design System, Tailwind CSS v4 & Anti-AI-Pattern Rules**:
  [design-system-and-anti-ai-patterns.md](./references/design-system-and-anti-ai-patterns.md)
  *(Read before designing/styling UI, reviewing Tailwind classes, or auditing for AI-slop code & visual patterns.)*
- **React 19, Next.js 15, Optimization & Bug Detection Checklist**:
  [react-nextjs-optimization-and-bugs.md](./references/react-nextjs-optimization-and-bugs.md)
  *(Read before optimizing renders/bundles, writing Server/Client boundaries, integrating Inertia.js, or auditing for bugs.)*

## 6. Pre-Completion Verification

Before declaring any task complete:
1. Run `pnpm registry:fresh --all` if any registry file, JSDoc tag, or import changed.
2. Run `pnpm test` — confirm all component tests pass.
3. Run `pnpm exec tsc --noEmit` and `pnpm lint` — confirm zero errors.
4. Verify light and dark mode contrast and keyboard accessibility for UI edits.
5. Check `git diff` against the anti-AI-pattern and bug-detection checklists in `references/`.
