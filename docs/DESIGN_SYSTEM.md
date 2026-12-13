# StoryMind — Design System

> Visual language, component library, and usage guidelines for the StoryMind UI.

---

## 🎨 Color Palette

### Theme Tokens (CSS Variables)

The entire UI uses CSS custom properties so both dark and light themes work seamlessly.

#### Dark Theme (default)

| Token | Value | Usage |
|-------|-------|-------|
| `--bg` | `#080c14` | Page background |
| `--bg-card` | `rgba(255,255,255,0.05)` | Card/panel backgrounds |
| `--bg-header` | `rgba(8,12,20,0.92)` | Sticky header (frosted) |
| `--border` | `rgba(255,255,255,0.10)` | All borders and dividers |
| `--text-1` | `#f1f5f9` | Primary text, headings |
| `--text-2` | `#cbd5e1` | Body text, descriptions |
| `--text-3` | `#94a3b8` | Muted text, labels, captions |
| `--accent` | `#6366f1` | Links, active states |
| `--nav-active` | `#6366f1` | Active nav tab background |
| `--nav-hover` | `rgba(255,255,255,0.06)` | Nav tab hover |
| `--shadow-card` | `0 4px 24px rgba(0,0,0,0.45)` | Card elevation |

#### Light Theme

| Token | Value | Usage |
|-------|-------|-------|
| `--bg` | `#f0f4f8` | Page background |
| `--bg-card` | `#ffffff` | Card/panel backgrounds |
| `--bg-header` | `rgba(240,244,248,0.95)` | Sticky header |
| `--border` | `rgba(0,0,0,0.10)` | All borders |
| `--text-1` | `#0f172a` | Primary text |
| `--text-2` | `#1e293b` | Body text |
| `--text-3` | `#475569` | Muted text |
| `--accent` | `#4338ca` | Links, active states |
| `--nav-active` | `#4338ca` | Active nav tab |
| `--shadow-card` | `0 2px 16px rgba(0,0,0,0.08)` | Card elevation |

---

### Brand / Accent Colors (hardcoded)

| Name | Hex | Usage |
|------|-----|-------|
| Indigo | `#6366f1` | Primary accent, buttons, charts |
| Violet | `#8b5cf6` | Secondary accent, agent pipeline |
| Purple | `#a855f7` | Streaming indicator, gradients |
| Emerald | `#10b981` | Success states, positive data |
| Amber | `#f59e0b` | Warning, demo mode badge |
| Rose | `#f43f5e` | Error states, danger |
| Sky | `#0ea5e9` | Info, links |
| Pink | `#ec4899` | Charts (4th color) |

### Chart Palette

```
['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#14b8a6']
```

### Stat Card Colors (per category)

| Color | Border | Background | Usage |
|-------|--------|------------|-------|
| indigo | `rgba(99,102,241,0.25)` | `rgba(99,102,241,0.08)` | Total Records |
| emerald | `rgba(16,185,129,0.25)` | `rgba(16,185,129,0.08)` | Entertainment |
| amber | `rgba(245,158,11,0.25)` | `rgba(245,158,11,0.08)` | App Category |
| rose | `rgba(244,63,94,0.25)` | `rgba(244,63,94,0.08)` | Top Device |
| violet | `rgba(139,92,246,0.25)` | `rgba(139,92,246,0.08)` | Age Group |
| sky | `rgba(14,165,233,0.25)` | `rgba(14,165,233,0.08)` | High Usage |

---

## 🔤 Typography

### Font Family
```css
font-family: 'Inter', system-ui, sans-serif;
```

### Font Sizes (responsive)

| Screen | Base Size |
|--------|-----------|
| Mobile (< 640px) | `15px` |
| Tablet (640–1280px) | `16px` |
| Desktop (> 1280px) | `17px` |

### Scale

| Token | Size | Usage |
|-------|------|-------|
| `text-[10px]` | 10px | Stat card labels on mobile |
| `text-xs` | 12px | Captions, badges, labels |
| `text-sm` | 14px | Body text, descriptions |
| `text-base` | 16px | Story paragraphs |
| `text-lg` | 18px | Stat card values on mobile |
| `text-xl` | 20px | Section headings on mobile |
| `text-2xl` | 24px | Section headings on tablet |
| `text-3xl` | 30px | Section headings on desktop |
| `text-4xl` | 36px | Hero heading |

### Font Weights

| Weight | Usage |
|--------|-------|
| `font-normal` (400) | Body text |
| `font-medium` (500) | Nav labels, secondary buttons |
| `font-semibold` (600) | Card titles, sub-headings |
| `font-bold` (700) | Section headings |
| `font-extrabold` (800) | Stat card values, hero |

---

## 📐 Spacing & Layout

### Max Width
```
max-w-[1600px]   — main content area
max-w-2xl        — upload page content
```

### Page Padding (responsive)

| Breakpoint | Horizontal | Vertical |
|------------|-----------|---------|
| Mobile | `px-4` (16px) | `py-6` (24px) |
| Tablet `sm` | `px-6` (24px) | `py-8` (32px) |
| Desktop `lg` | `px-8` (32px) | `py-10` (40px) |

### Border Radius

| Token | Size | Usage |
|-------|------|-------|
| `rounded-lg` | 8px | Buttons, badges, small elements |
| `rounded-xl` | 12px | Cards, inputs, tabs |
| `rounded-2xl` | 16px | Upload zone, feature cards |
| `rounded-full` | 999px | Pills, avatars, toggles |

### Grid Systems

| Layout | Columns |
|--------|---------|
| Stat cards | 2 mobile → 3 tablet → 6 desktop |
| Charts | 1 mobile → 2 desktop |
| Upload features | 2 columns |
| Compare view | 1 mobile → 2 desktop |

---

## 🧩 Components

### Button

Variants: `primary` | `secondary` | `ghost` | `danger`
Sizes: `sm` | `md` | `lg`

```tsx
<Button variant="primary" size="md">Generate Story</Button>
<Button variant="secondary" size="md">Regenerate</Button>
<Button loading={true}>Generating…</Button>
```

| Variant | Background | Text |
|---------|-----------|------|
| `primary` | `bg-indigo-600` → hover `bg-indigo-500` | White |
| `secondary` | `var(--bg-card)` | `var(--text-1)` |
| `ghost` | Transparent | `var(--text-2)` |
| `danger` | `bg-red-600` | White |

---

### Card

```tsx
<Card>
  <CardHeader><CardTitle>Title</CardTitle></CardHeader>
  <CardContent>Content</CardContent>
</Card>
```

- Background: `var(--bg-card)`
- Border: `var(--border)`
- Border radius: `rounded-2xl`
- Shadow: `var(--shadow-card)`
- Backdrop blur: `blur(8px)`

---

### Badge

Variants: `default` | `success` | `warning` | `danger` | `info`

```tsx
<Badge variant="success">Live</Badge>
<Badge variant="warning">Demo</Badge>
<Badge variant="danger">Error</Badge>
```

| Variant | Background | Text |
|---------|-----------|------|
| `default` | `var(--bg-card)` | `var(--text-2)` |
| `success` | `emerald-500/15` | `emerald-600` |
| `warning` | `amber-500/15` | `amber-600` |
| `danger` | `red-500/15` | `red-600` |
| `info` | `indigo-500/15` | `indigo-600` |

---

### StatCard

```tsx
<StatCard label="Total Records" value={200} color="indigo" sub="records" />
```

- No icon — value-first design
- Font: `text-lg sm:text-xl lg:text-2xl font-extrabold`
- Label: `text-[10px] sm:text-xs uppercase tracking-wider`
- Uses `wordBreak: 'break-word'` to prevent overflow

---

### Tabs

```tsx
<Tabs defaultValue="human">
  <TabsList>
    <TabsTrigger value="human">Human Written</TabsTrigger>
    <TabsTrigger value="agentic">Agentic AI</TabsTrigger>
  </TabsList>
  <TabsContent value="human">...</TabsContent>
</Tabs>
```

- Active: `bg-indigo-600 text-white`
- Inactive: `var(--text-1)` with hover `bg-black/5`
- Mobile: horizontal scroll enabled

---

### Agent Pipeline

```tsx
<AgentPipeline agents={AGENT_STEPS} statuses={statuses} />
```

| Status | Border | Background | Icon |
|--------|--------|-----------|------|
| `idle` | `var(--border)` | Transparent | ○ Circle |
| `active` | `rgba(139,92,246,0.6)` | `rgba(139,92,246,0.15)` | ⟳ Spinner |
| `done` | `rgba(16,185,129,0.4)` | `rgba(16,185,129,0.1)` | ✓ Check |

Progress bar: gradient `#7c3aed → #a855f7`

---

### Streaming Story Card

- **Live badge**: purple pill with pulsing dot
- **Cursor**: `w-0.5 h-4` purple block, `animate-pulse`
- **Download PDF** button: shown only after streaming completes

---

## 🎞️ Animations

| Class | Keyframe | Duration | Usage |
|-------|----------|----------|-------|
| `.animate-float` | Bob up/down + rotate | 4s infinite | Upload page stickers |
| `.animate-float2` | Bob variant 2 | 5s infinite | Upload page stickers |
| `.animate-float3` | Bob variant 3 | 3.5s infinite | Upload page stickers |
| `.animate-pulse-glow` | Box shadow pulse | 2s infinite | Upload icon ring |
| `.animate-slideUp` | Fade + translateY(20px→0) | 0.5s | Section entrances |
| `.animate-slideUp-delay1–4` | Same with 0.1–0.4s delay | 0.5s | Staggered entrances |
| `.animate-bounceIn` | Scale 0→1.2→1 | 0.5s | Success emoji |
| `.shimmer-bar` | Gradient shimmer | 1.5s infinite | Upload progress bar |
| `.orbit-dot` | Circular orbit | 3s infinite | Upload icon orbit dots |
| `.confetti-1–5` | Translate + rotate out | 0.8s | Upload success |
| `.animate-wiggle` | Rotate ±3deg | 0.4s | Drag-over effect |

---

## 📱 Responsive Breakpoints

Using Tailwind CSS breakpoints:

| Prefix | Min Width | Target |
|--------|-----------|--------|
| *(none)* | 0px | Mobile first |
| `sm:` | 640px | Large phones, small tablets |
| `md:` | 768px | Tablets |
| `lg:` | 1024px | Laptops |
| `xl:` | 1280px | Desktops |
| `2xl:` | 1536px | Large screens |

### Key responsive rules

- Nav: icons only on mobile, labels on `sm+`
- Charts: `h-200` mobile → `h-260` tablet → `h-320` desktop
- Stat grid: 2 cols → 3 cols → 6 cols
- Pie charts: show legend on mobile instead of inline labels
- Activity split: stacked on mobile, side-by-side on `sm+`
- Story tabs: horizontal scroll on mobile

---

## 🌙 Dark / Light Mode

Toggle is stored in `localStorage` as `sm-theme`.

```ts
// useTheme hook
const toggle = () => setTheme(t => t === 'dark' ? 'light' : 'dark')
```

- Dark (default): `html.dark` class on `<html>`
- Light: `html.light` class on `<html>`
- All colors use CSS variables — no hardcoded theme values in components

---

## 🗂️ File Structure

```
frontend/src/
├── index.css                  ← All CSS variables, animations, global styles
├── components/
│   ├── ui/
│   │   ├── button.tsx         ← Button component
│   │   ├── badge.tsx          ← Badge component
│   │   ├── card.tsx           ← Card, CardHeader, CardTitle, CardContent
│   │   └── tabs.tsx           ← Tabs, TabsList, TabsTrigger, TabsContent
│   ├── StatCard.tsx           ← Dashboard stat cards
│   ├── Charts.tsx             ← Demo screen-time charts
│   ├── DynamicCharts.tsx      ← Auto-generated charts for any CSV
│   └── StoriesSection.tsx     ← Full streaming story UI
└── lib/
    └── utils.ts               ← cn() helper (clsx + tailwind-merge)
```

---

*StoryMind Design System — maintained by [Manikanta Saiteja](https://saiteja.cloud)*
