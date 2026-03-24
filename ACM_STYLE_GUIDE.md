# ACM Design System — Style Reference

How to match the look and feel of ACM Photos when building other ACM sites (like ACM Applications).

> There is also a reference folder in the root of the **ACM Portal** repo with additional brand assets and patterns. Check there for anything not covered here.

---

## Typography

**Font:** Gilroy (full family, OTF files in `public/fonts/gilroy/`)

Copy the entire `public/fonts/gilroy/` directory into your new project and import it the same way:

```css
@import url("/fonts/gilroy/gilroy.css");

* {
  font-family: "Gilroy", sans-serif;
}
```

Tailwind config:

```ts
fontFamily: {
  sans: ["Gilroy", "sans-serif"],
}
```

**Weight usage:**
- Page titles: `font-semibold` (h1, h2)
- Card headings: `font-semibold` at `text-base` or `text-sm`
- Body text: default weight
- Buttons: `font-medium` (primary), default (secondary)
- Labels / metadata: `text-xs text-muted-foreground`

---

## Color Palette

Dark mode only. All colors use HSL CSS variables so they can be swapped per-theme later.

### Base tokens (paste into your `globals.css` `@layer base`)

```css
:root {
  --background: 0 0% 3.9%;
  --foreground: 0 0% 98%;
  --card: 0 0% 3.9%;
  --card-foreground: 0 0% 98%;
  --popover: 0 0% 3.9%;
  --popover-foreground: 0 0% 98%;
  --primary: 0 0% 98%;
  --primary-foreground: 0 0% 9%;
  --secondary: 0 0% 14.9%;
  --secondary-foreground: 0 0% 98%;
  --muted: 0 0% 14.9%;
  --muted-foreground: 0 0% 63.9%;
  --accent: 0 0% 14.9%;
  --accent-foreground: 0 0% 98%;
  --destructive: 0 62.8% 30.6%;
  --destructive-foreground: 0 0% 98%;
  --border: 0 0% 14.9%;
  --input: 0 0% 14.9%;
  --ring: 0 0% 83.1%;
}
```

### Division gradients

Every ACM division has a signature gradient. Use these for primary CTAs, accent bars, and division badges:

```ts
backgroundImage: {
  "acm-gradient":         "linear-gradient(94deg, #E10087 10.67%, #4004C0 93.37%)",
  "media-gradient":       "linear-gradient(98deg, #E10087 7.24%, #FFD600 95.11%)",
  "research-gradient":    "linear-gradient(98deg, #EA5400 18.05%, #FFC700 94.8%)",
  "education-gradient":   "linear-gradient(98deg, #56E100 7.24%, #00EAC0 95.11%)",
  "projects-gradient":    "linear-gradient(98deg, #008CF1 7.24%, #00ECEC 95.11%)",
  "development-gradient": "linear-gradient(97deg, #9900E1 7.31%, #5200FF 59.32%)",
  "community-gradient":   "linear-gradient(98deg, #FFB800 18.05%, #ADFF00 94.8%)",
  "hackutd-gradient":     "linear-gradient(98deg, #FE002E 7.24%, #AD00FF 95.11%)",
  "industry-gradient":    "linear-gradient(98deg, #6F6F6F 7.24%, #FFFFFF 95.11%)",
}
```

**Usage pattern:** Pick the gradient that matches the sub-org owning the page. ACM Photos uses `media-gradient` everywhere. ACM Applications might use `acm-gradient` (the main pink-to-purple) or whichever division is most relevant.

---

## Component Patterns

### Cards

The universal card pattern — rounded corners, subtle border, same-as-background fill:

```html
<div class="rounded-xl border border-border bg-card p-4">
  <!-- optional accent bar at top -->
  <div class="mb-2 h-1.5 w-14 rounded-full bg-acm-gradient" />
  <h2 class="text-base font-semibold">Title</h2>
  <p class="mt-1 text-sm text-muted-foreground">Description</p>
</div>
```

The little gradient bar at the top of cards is a signature element. Use it on feature cards, form sections, info panels.

### Buttons

**Primary** (gradient):
```html
<button class="h-10 rounded-md bg-acm-gradient px-4 text-sm font-medium text-primary-foreground">
  Do thing
</button>
```

**Secondary** (border):
```html
<button class="h-10 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-secondary transition">
  Other thing
</button>
```

**Ghost / link-style:**
```html
<button class="text-xs text-muted-foreground hover:text-foreground transition">
  Subtle action
</button>
```

### Inputs

```html
<input class="h-11 w-full rounded-md border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
```

### Tags / Badges

```html
<span class="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
  tag name
</span>
```

Active/selected state:
```html
<span class="rounded-full border-transparent bg-acm-gradient px-3 py-1 text-xs text-primary-foreground">
  active tag
</span>
```

---

## Layout

### Page container

Every page uses the same max-width container with horizontal padding:

```html
<div class="mx-auto w-full max-w-6xl px-6 py-10">
  <!-- page content -->
</div>
```

### Navbar

- Height: `h-16`
- Same `max-w-6xl px-6` container as pages
- Logo left, nav links center-left, user menu right
- Active link: `bg-secondary text-foreground`
- Inactive link: `text-muted-foreground hover:text-foreground`
- Mobile: hamburger menu with backdrop overlay

### Footer

The footer is designed to be **identical across all ACM sites**. Copy `Footer.tsx` and `footer.config.ts` directly, then update the first section's title and links to match your app.

Structure:
- Left column: chapter logo + tagline + social icons
- Right columns: 2-3 link groups
- Bottom bar: copyright + "made with ♥ by acm dev"

Social links (keep these the same everywhere):
```ts
community: {
  discord: "https://discord.gg/V9SHCKuXhX",
  instagram: "https://instagram.com/acmutd",
  github: "https://github.com/acmutd",
  linkedin: "https://www.linkedin.com/company/acmutd/",
}
```

### Background texture

The main content area has a subtle noise texture overlay:

```css
.background-container {
  position: relative;
  overflow: hidden;
}

.background-container::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: url("/assets/home/noise.png");
  background-blend-mode: overlay;
  opacity: 0.2;
}
```

Copy `public/assets/home/noise.png` into your project.

### Scrollbar

Hidden site-wide for a cleaner look:

```css
html { scrollbar-width: none; }
::-webkit-scrollbar { display: none; }
```

---

## Tech Stack (keep consistent)

| Layer | Library |
|-------|---------|
| Framework | React + Vite |
| Routing | React Router DOM |
| Styling | Tailwind CSS 3 + CSS variables |
| Data fetching | TanStack React Query |
| UI primitives | Radix UI |
| Icons | Lucide React |
| Class utils | clsx + tailwind-merge (`cn()` helper) |
| Animation | tailwindcss-animate |

### The `cn()` helper

```ts
// src/lib/cn.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

---

## Assets to copy

| File | What it is |
|------|-----------|
| `public/fonts/gilroy/` | Full Gilroy font family |
| `public/assets/acm-logo.png` | Small ACM logo for navbar |
| `public/assets/chapter-logo.png` | Larger chapter logo for footer |
| `public/assets/home/noise.png` | Background noise texture |

---

## Vibe notes

- **Dark only** — no light mode toggle (yet). The near-black background (`hsl(0 0% 3.9%)`) is the identity.
- **Minimal chrome** — borders are very subtle (`hsl(0 0% 14.9%)`), cards are the same color as the background. Depth comes from borders, not shadows.
- **Gradient as accent, not wallpaper** — gradients appear on primary buttons, the tiny accent bars on cards, and active tag pills. Never as full-section backgrounds.
- **Text hierarchy is simple** — white (`text-foreground`) for headings and primary text, gray (`text-muted-foreground`) for everything else. Two levels, that's it.
- **Rounded but not bubbly** — `rounded-md` for buttons and inputs, `rounded-xl` for cards and panels. No `rounded-full` except on tag pills.
- **Transitions everywhere** — every interactive element has `transition` for hover/focus state changes. Keeps things feeling smooth without being flashy.
- **Copy is casual** — "Peechi approves this workflow!", "Tiny app, big respect for your data.", the em-dash joke on the privacy page. Match this tone.
