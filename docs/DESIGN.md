# SaarthiAI — Minimal Design System

## Philosophy
Move from heavy gradients / large shadows / many colors → **flat, quiet,
high-contrast minimalism**. One accent color, generous whitespace, thin
borders instead of shadows, restrained motion.

## Tokens

| Token | Old | New |
|---|---|---|
| Background | `#0B1F4B` gradients everywhere | `#FFFFFF` / `#FAFAFA` |
| Ink (primary text) | `#0B1F4B` | `#0A0A0A` |
| Muted text | `text-gray-500` (inconsistent) | `#6B7280` |
| Accent | `#FF6B00` | `#FF6B00` (kept — it's the brand color, used *sparingly*: one CTA per screen) |
| Borders | mixed shadow/gradient cards | `1px solid #E5E7EB` |
| Radius | `rounded-2xl` (16px) everywhere | `rounded-xl` (12px) — one consistent value |
| Shadow | `shadow-xl`, `shadow-2xl` layered | `shadow-sm` only on hover/focus, none at rest |
| Motion | multiple animated gradients | one 150ms ease transition on interactive elements only |

## Rules
1. **One accent per view.** Orange is reserved for the single primary action;
   everything else is ink/gray/white.
2. **No gradients** on backgrounds or buttons. Flat fills only.
3. **Borders, not shadows**, to separate content at rest. Shadows only appear
   on hover/active states, and stay subtle (`shadow-sm`).
4. **Typography scale**: `text-2xl font-semibold` for page titles, `text-sm`
   for body, `text-xs text-gray-500` for meta. No more than 2 weights per
   screen (`font-medium` / `font-semibold`).
5. **Whitespace over decoration.** Prefer padding (`p-6`+) over dividers,
   icons, and background tints to create structure.
6. **Icons** stay `lucide-react`, size 16–20px, `text-gray-400` at rest,
   `text-[#0A0A0A]` or accent on active/hover — never colored by default.

## Reference Implementation
`src/pages/Login.jsx` and `src/pages/Signup.jsx` were rebuilt using these
tokens: white page, centered card with a **1px border (no shadow at rest)**,
flat orange primary button, gray-bordered secondary (Google) button, and a
plain top-left wordmark instead of a big centered logo block.

## Rollout Checklist (apply to remaining pages)
- [ ] `CustomerLayout` / `Sidebar` — flatten the navy sidebar to white or
      near-black flat fill, remove gradient, use border-right instead of shadow
- [ ] `CustomerDashboard` — replace gradient stat cards with bordered flat cards
- [ ] `ChatAgent` header — already updated to flat navy-free header (see below)
- [ ] `PremiumCalculator`, `MyPolicies`, `PolicyCompare` — swap `rounded-2xl`
      + `shadow-xl` combos for `rounded-xl` + `border`
- [ ] Buttons: replace every `bg-gradient-to-r` button with flat
      `bg-[#FF6B00]` (primary) or `bg-white border` (secondary)

## Login/Signup Screenshot Reference
The uploaded chat screenshot's header (dark navy `#0B1F4B` bar, orange
wordmark accent, clean single-column layout) was used as the brand anchor —
the new auth pages keep the same wordmark treatment but move the bulk of the
UI to flat white/ink for a calmer, more minimal feel, per your "make it
minimal" direction.
