# FitMyFeat Frontend Design Rules

FitMyFeat is a premium, minimal gym SaaS. Direction: Apple-inspired simplicity, charcoal, white, one neon lime accent. The UI should feel clean, calm, premium, fast, spacious, consistent. It must not feel gaming-like, cyberpunk, cluttered, over-animated, gradient-heavy, or decorative.

Golden rule: every visual element must improve usability, hierarchy, feedback, or navigation. Otherwise remove it.

Priority when decisions conflict: usability, accessibility, clarity, consistency, performance, polish, decoration.

## Color
- Tokens live in `app/globals.css`. Palette: background `#0B0D0D`, surface `#111414`, elevated `#171A1A`, border `#242828`, text `#F5F5F5` / `#969C9C` / `#666D6D`, neon `#C7FF3D` (`--primary`).
- Ratio target: charcoal 75%, white/grey 20%, neon 5%. Neon is an accent, not a theme.
- Neon is for: primary actions, active nav, focus, selected state, important metrics, progress, brand details, key interactive feedback. Not for: every icon, heading, card, border, background, large areas.
- One brand accent only. No purple, pink, cyan, blue, or orange as brand colors.
- Semantic colors only for state: success `#7DDC83`, warning `#E8C36A`, destructive `#F47777`, info `#8AAEF7`. Keep status quiet: prefer "● Active" over a loud badge. Never use color as the only signal.
- Never hardcode colors in components (`bg-[#C7FF3D]`). Use tokens: `bg-primary`, `text-foreground`, `border-border`, `bg-card`, `text-muted-foreground`. No `bg-black` / `text-white`.
- Dark is the default theme and never pure black. A light theme exists. Both themes use the same token names; only the values in `app/globals.css` differ (`:root` is light, `.dark` is dark).
- `bg-primary` is the neon fill (primary buttons, selection). For accent text and thin indicators use `text-primary-strong` / `bg-sidebar-primary`, which stay readable in light mode. Never use `text-primary` on a light surface.
- Theme choice (light, dark, system) lives in `lib/theme.ts` and `components/layout/theme-toggle.tsx`. Don't add per-component `dark:` overrides when a token can express the difference.

## Typography
- Geist. Page title 28-32px/600, section 18-20px/600, card title 15-16px/600, body 14-15px/400, label 13-14px/500, caption 12-13px/400.
- Weights 500 or 600. No giant headings in admin pages, no long uppercase text. Muted text for supporting info. Typography creates hierarchy, not decoration.

## Spacing and layout
- Page padding 24-32px, section gap 24-32px, card padding 20-24px, form field gap 16-20px, table rows 48-56px. Desktop content max-width 1440px.
- When in doubt, add whitespace before adding another element.
- Page structure: page header (title + description/actions), primary content, supporting content. Don't put everything in cards. Cards group related info.

## Shape, depth
- Radius: small controls 6-8px, inputs 8px, cards 10px, dialogs and large panels 14px. `rounded-full` only for avatars, status dots, and semantically pill-shaped controls.
- Borders before shadows. Shadows (`shadow-elevated`, `shadow-dialog`) only for dialogs, dropdowns, popovers, floating panels. No neon glow, no layered shadows.
- No gradients (including text and animated) and no glassmorphism (`backdrop-blur`, translucent/frosted panels) without a specific design requirement.

## Components
- shadcn/ui is the foundation (Button, Input, Select, Dialog, Sheet, Dropdown, Table, Card, Toast, Skeleton, Alert). Customize when needed. Don't force complex product UI into generic shadcn components.
- Custom UI is allowed for real FitMyFeat workflows (gym setup progress, gym status card, permission matrix, admin metrics, activation workflow). Don't create custom components just to change a color or spacing value.
- Buttons: neon primary for the single most important action, charcoal with subtle border for secondary, destructive color only when destructive. Hover slightly brighter, active scale about 0.98, visible focus ring.
- Cards: border + charcoal surface + small radius + whitespace. Example: label, big number, small supporting line. No big icons, illustrations, or glow.
- Forms: simple and focused. No card per field, no decorative icons, no extra descriptions, no multi-column unless it helps, no multi-step unless the workflow needs it.
- Tables: comfortable rows, subtle borders, sensible column count, few badges and icons, numbers aligned consistently, actions on the right. Always provide loading, empty, and error states. Not a data-grid unless required.
- Sidebar: quiet and functional. Active state is a slightly lighter charcoal background plus a subtle neon indicator and clear text contrast. No large neon blocks, big icons, gradients, or animated items.
- Icons: Lucide only, consistent sizes (14-16 small, 18-20 default, 24 large), only where they aid comprehension. No emoji icons.
- Dialogs: small, focused, easy to dismiss. For destructive confirmation, important state changes, focused forms. Never whole pages.
- Toasts: meaningful feedback only ("Gym created successfully."), not tiny interactions.
- Dashboards: information hierarchy first. A chart must answer a real business question. No 20-card dashboards.
- Admin UI favors data clarity, actions, status, search/filter where required. Owner UI may have slightly more personality (clear gym status, setup progress, primary actions) but the same visual language.

## States
- Loading: skeletons when layout is known, otherwise a small indicator. No full-screen spinners per request.
- Empty: say what happened and the next step, with an action ("No gyms yet. Create your first gym to get started. [Create Gym]"). No decorative illustrations.
- Error: clear, short, actionable ("Unable to load gyms. Please try again. [Try Again]"). Don't expose raw backend errors unless appropriate.

## Motion
- Motion communicates state change, hierarchy, feedback, continuity. Never decoration.
- Durations: micro 120-160ms, normal 180-220ms, dialog 200-260ms, page 200-300ms. Easing: ease-out or `--ease-fitmyfeat`.
- Allowed: opacity, small translate (about 4px), small scale, color/border transitions. Avoid large slides, bouncing, spinning, pulsing, looping, animated backgrounds, particles, glow animations.
- If users notice the animation more than the content, it's too strong.
- Always respect `prefers-reduced-motion` (handled globally in `globals.css`).

## Responsive and accessibility
- Desktop: sidebar + content. Mobile: header + Sheet navigation. Reorganize content, don't just shrink it.
- Keyboard navigation, visible focus, proper labels, semantic HTML, sufficient contrast, accessible dialogs and form errors. `aria-*` only when genuinely necessary.

## Consistency and AI behavior
- The same concept looks the same everywhere (primary button, status treatment, page title, card, input, dialog).
- Before creating UI: inspect the existing system, reuse components and tokens, and ask "does FitMyFeat already have a pattern for this?" If not, build the smallest reusable solution.
- Don't invent colors, spacing systems, icon libraries, or animation libraries. Don't redesign unrelated screens or add one-off visual patterns.

## Golden rules
Less UI is better UI. Whitespace is a feature. Neon is an accent, not a theme. Typography creates hierarchy. Animation communicates, not decorates. Borders before shadows. Clarity before aesthetics. Reuse before reinventing. Consistency before creativity. Every element must earn its place. The simplest clean solution wins.
