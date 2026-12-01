# Design System, Tailwind CSS v4 & Anti-AI-Pattern Standards

## 1. Tailwind CSS v4 & Token Discipline

MICTO UI Kit uses **Tailwind CSS v4** (`@import "tailwindcss";`, `@theme inline`, `shadcn/tailwind.css`, `radix-vega` style, OKLCH color variables in `app/globals.css`).

### Semantic Tokens Only
- Always use semantic theme tokens: `bg-background`, `text-foreground`, `bg-card`, `text-card-foreground`, `bg-muted`, `text-muted-foreground`, `bg-primary`, `text-primary-foreground`, `bg-secondary`, `bg-accent`, `border-border`, `bg-destructive`, `text-destructive`, `ring-ring`.
- Never hardcode raw hex/rgb colors or arbitrary slate/zinc/gray scales (`bg-gray-100`, `text-slate-600`, `#fff`) when a semantic token exists — hardcoded colors break dark mode (`.dark`) and consumer theming.
- For status accents where semantic tokens are not sufficient (e.g. success/warning badges in LGU workflows), ensure both light and `dark:` variants meet WCAG AA contrast (4.5:1 for text, 3:1 for UI controls).
- Use `tabular-nums` (`font-variant-numeric: tabular-nums`) for all numeric columns, salary figures, DTR timestamps, row indices, and counters.
- Prefer `size-*` over matching `h-* w-*` pairs in Tailwind v4, and use `cn()` from `@/lib/utils` for all conditional/overridable class merging.
- Define multi-variant component styling with `class-variance-authority` (`cva`) rather than deeply nested ternary chains.

### LGU & Enterprise Visual Craft
MICTO components serve real municipal government workflows (payroll, DTR attendance, document routing, approval workflows, audit trails, RBAC). Design for **clarity, density control, and operational trust**:
- High information legibility, crisp 1px borders (`border-border`), subtle elevation (`shadow-xs` / `shadow-sm`), and restrained motion (`transition-colors`, `duration-150`–`200`).
- Support compact/default/comfortable density or responsive collapsing (`flex-col sm:flex-row`) for data-heavy tables and timelines.
- Icons come strictly from `lucide-react` at consistent strokes and sizes (`size-4` inside buttons/inputs, `size-3.5` inside badges/compact controls).

---

## 2. Anti-AI-Pattern Rules (UI & Design)

Actively reject generic "AI-generated" visual clichés:

1. **No Gratuitous Glow, Glass, or Mesh Gradients in Components**:
   `app/globals.css` contains `.glass`, `.glow`, and `.mesh-gradient` helpers, mainly for marketing/docs flair. Do **not** slap `.glow`, `.glass`, `backdrop-blur`, or radial/rainbow gradients onto operational UI components (cards, tables, forms, modals, badges).
2. **No Purple/Cyan SaaS Slop**:
   MICTO's primary token is a grounded crimson/red OKLCH hue (`--primary`). Never introduce off-brand neon purple/indigo/cyan gradients or glowing borders.
3. **No Emoji as UI Icons**:
   Never use Unicode emojis (`🚀`, `✨`, `🔥`, `✅`) inside UI components or buttons. Use `lucide-react` icons with proper `aria-hidden="true"` (or `sr-only` labels for icon-only buttons).
4. **No Fake Decorative Boilerplate**:
   Avoid meaningless pulsing progress bars, fake status pills, "AI-powered" buzzword copy, or repetitive identical 3-card grids in demos and docs. Use realistic LGU sample data (e.g., Angono municipal departments, voucher/routing numbers, Philippine Peso `₱` formatting, real workflow steps).
5. **No Animation Noise**:
   Avoid `animate-bounce` or widespread `animate-pulse` on static chrome. Reserve `animate-pulse` strictly for skeletons or a single active-step indicator, and respect `motion-reduce:animate-none`.

---

## 3. Anti-AI-Pattern Rules (Code)

Actively reject low-signal AI-generated code habits:

1. **No Narrating Comments**:
   Never write comments that restate the next line (`// Set loading state`, `// Render header`, `// Loop through items`). Comment **why** a non-obvious invariant, workaround, or trade-off exists (like the `"use no memo"` or `sortingStateRef` explanations in `data-table.tsx`).
2. **No Speculative Abstraction or Dead Props**:
   Do not create wrapper helpers, factory layers, or config props for hypothetical future features that have zero callers. Every exported prop must be wired, documented in `PropsTable`, and testable.
3. **No Boolean Prop Soup**:
   When a component accumulates >3 mutually interacting boolean flags (`isCompact`, `isBorderless`, `showHeader`, `hasFooter`, `isCard`), refactor to explicit `variant` / `density` unions or composable sub-components (`Root`, `Header`, `Content`, `Actions`).
4. **No Silent Error Swallowing**:
   Never write empty `catch {}` blocks for network/upload/async actions. (Only benign environment guards like `localStorage` quota/private-mode fallbacks may ignore errors, with a concise reason comment.)
5. **No Lazy Type Escapes**:
   Never silence TypeScript with `as any`, `@ts-ignore`, `@ts-expect-error` (without a narrow justification), or `!` non-null assertions where proper narrowing or Zod parsing belongs.
6. **No Copy-Pasted `useEffect` Prop Mirrors**:
   Do not copy props into `useState` and then synchronize them back with `useEffect`. Derive values during render or use a controlled/uncontrolled pattern (`controlled ?? internal`).
7. **No Unstable Inline Object/Function Allocations in Context Providers**:
   Never pass `<MyContext.Provider value={{ a, b }}>` inline without `React.useMemo` when descendants subscribe to context — every parent render otherwise forces all consumers to re-render.
