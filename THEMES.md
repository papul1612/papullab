# Theme Changes Documentation

## Overview
All theme customizations are in two files:
- `src/index.css` - Theme color definitions (CSS variables)
- `src/components/Sidebar.tsx` - Theme menu UI and theme list

---

## All 8 Themes

### 1. Neon Holographic (Default)
**Theme ID:** `neon-holographic`
**CSS:** `:root` (default, no data-theme attribute)
**Icon:** Sparkles
**Colors:** `from-cyan-500 to-purple-500`

**Colors:**
- Background: `0 0% 2%` (near black)
- Primary: `185 100% 50%` (neon cyan)
- Secondary: `290 100% 56%` (neon purple)
- Accent: `185 100% 50%` (neon cyan)
- Neon cyan: `185 100% 50%`
- Neon purple: `290 100% 56%`
- Neon green: `150 80% 45%`
- Neon amber: `35 100% 50%`

---

### 2. Ancient Kingdom
**Theme ID:** `tokyo-night`
**CSS:** `[data-theme="tokyo-night"]` (line ~60)
**Icon:** Crown
**Colors:** `from-amber-500 to-yellow-400`

**Colors:**
```css
--background: 30 25% 10%;        /* Deep royal brown */
--foreground: 35 20% 80%;
--primary: 45 75% 55%;          /* Gold/amber - royal */
--secondary: 270 35% 45%;       /* Royal purple */
--accent: 30 50% 50%;            /* Bronze */
--destructive: 0 50% 45%;       /* Deep crimson */
--neon-cyan: 45 75% 55%;         /* Gold */
--neon-purple: 270 35% 55%;      /* Purple */
--neon-green: 150 40% 45%;
--neon-amber: 35 70% 50%;        /* Bronze/amber */
--neon-red: 0 50% 45%;
```

---

### 3. Midnight Code
**Theme ID:** `midnight`
**CSS:** `[data-theme="midnight"]` (line ~275)
**Icon:** Moon
**Colors:** `from-teal-600 to-cyan-500`

**Colors:**
```css
--background: 200 40% 8%;        /* Deep teal/blue-green */
--foreground: 195 15% 75%;
--primary: 180 80% 55%;          /* Cyan */
--secondary: 170 50% 45%;        /* Soft turquoise */
--accent: 175 55% 50%;           /* Teal */
--destructive: 35 85% 55%;       /* Warm amber */
--neon-cyan: 180 80% 55%;
--neon-purple: 175 55% 50%;
--neon-green: 160 55% 45%;
--neon-amber: 40 85% 55%;
--neon-red: 350 75% 55%;
```

---

### 4. Deep Ocean AI
**Theme ID:** `deep-ocean`
**CSS:** `[data-theme="deep-ocean"]` (line ~336)
**Icon:** Waves
**Colors:** `from-blue-600 to-cyan-400`

**Colors:**
```css
--background: 210 45% 8%;        /* Deep ocean blue */
--foreground: 195 20% 72%;
--primary: 190 80% 55%;          /* Ocean cyan */
--secondary: 220 50% 45%;        /* Deep blue */
--accent: 175 60% 45%;           /* Aqua */
--destructive: 10 75% 55%;       /* Coral */
--neon-cyan: 190 80% 55%;
--neon-purple: 220 50% 45%;
--neon-green: 165 55% 42%;
--neon-amber: 35 80% 55%;
--neon-red: 10 75% 55%;
```

---

### 5. Dracula
**Theme ID:** `dracula`
**CSS:** `[data-theme="dracula"]` (line ~168)
**Icon:** Gem
**Colors:** `from-purple-600 to-pink-500`

**Colors:**
```css
--background: 260 26% 12%;
--foreground: 300 20% 90%;
--primary: 280 75% 66%;
--secondary: 314 70% 68%;
--accent: 158 68% 62%;
--destructive: 350 75% 60%;
--neon-cyan: 158 68% 62%;
--neon-purple: 280 75% 66%;
--neon-green: 145 58% 52%;
--neon-amber: 38 90% 55%;
--neon-red: 350 75% 60%;
```

---

### 6. Bharat Tritya (was: One Dark)
**Theme ID:** `one-dark`
**CSS:** `[data-theme="one-dark"]` (line ~219)
**Icon:** Castle
**Colors:** `from-orange-500 via-white to-green-500`

**Colors:**
```css
--background: 40 20% 95%;         /* Aesthetic off-white */
--foreground: 0 0% 15%;
--primary: 25 100% 50%;           /* Saffron #FF9933 */
--secondary: 0 0% 98%;            /* White */
--accent: 145 75% 38%;            /* India Green #138808 */
--destructive: 0 70% 45%;
--neon-cyan: 145 75% 38%;         /* India Green */
--neon-purple: 145 60% 45%;
--neon-green: 145 75% 38%;
--neon-amber: 25 100% 50%;        /* Saffron */
--neon-red: 0 70% 45%;
--glass-border: 145 30% 72%;
```

---

### 7. Executive (was: Night Owl)
**Theme ID:** `night-owl`
**CSS:** `[data-theme="night-owl"]` (line ~117)
**Icon:** Target
**Colors:** `from-amber-500 to-red-600`

**Colors:**
```css
--background: 220 50% 8%;         /* Deep navy - executive */
--foreground: 45 30% 92%;
--primary: 45 80% 55%;            /* Royal gold - leadership */
--secondary: 0 60% 45%;           /* Deep crimson - authority */
--accent: 220 80% 55%;            /* Navy */
--destructive: 0 70% 50%;
--neon-cyan: 200 80% 50%;
--neon-purple: 270 50% 50%;
--neon-green: 160 50% 45%;
--neon-amber: 45 80% 55%;
--neon-red: 0 70% 50%;
```

---

### 8. Reading Mode (was: Obsidian Pulse)
**Theme ID:** `obsidian-pulse`
**CSS:** `[data-theme="obsidian-pulse"]` (line ~395)
**Icon:** Book
**Colors:** `from-red-600 to-amber-600`

**Colors:**
```css
--background: 35 25% 92%;         /* Warm cream - aged paper */
--foreground: 20 30% 20%;
--primary: 0 60% 45%;             /* Deep burgundy red */
--secondary: 350 40% 50%;         /* Muted rose */
--accent: 25 70% 50%;             /* Rusty orange */
--destructive: 0 60% 45%;
--neon-cyan: 0 60% 50%;
--neon-purple: 280 40% 45%;
--neon-green: 145 50% 40%;
--neon-amber: 35 80% 50%;
--neon-red: 0 65% 48%;
```

---

## Sidebar.tsx Theme List
```tsx
const themes = [
  { id: 'neon-holographic' as ThemeMode, name: 'Neon Holographic', icon: Sparkles, colors: 'from-cyan-500 to-purple-500' },
  { id: 'tokyo-night' as ThemeMode, name: 'Ancient Kingdom', icon: Crown, colors: 'from-amber-500 to-yellow-400' },
  { id: 'midnight' as ThemeMode, name: 'Midnight Code', icon: Moon, colors: 'from-teal-600 to-cyan-500' },
  { id: 'deep-ocean' as ThemeMode, name: 'Deep Ocean AI', icon: Waves, colors: 'from-blue-600 to-cyan-400' },
  { id: 'obsidian-pulse' as ThemeMode, name: 'Reading Mode', icon: Book, colors: 'from-red-600 to-amber-600' },
  { id: 'night-owl' as ThemeMode, name: 'Executive', icon: Target, colors: 'from-amber-500 to-red-600' },
  { id: 'dracula' as ThemeMode, name: 'Dracula', icon: Gem, colors: 'from-purple-600 to-pink-500' },
  { id: 'one-dark' as ThemeMode, name: 'Bharat Tritya', icon: Castle, colors: 'from-orange-500 via-white to-green-500' }
];
```

---

## Theme Menu UI (Sidebar.tsx)

### Fixed Positioning with Portal
```tsx
{showThemeMenu && createPortal(
  <>
    <motion.div
      className="fixed left-[84px] bottom-16 bg-background/95 backdrop-blur-xl border border-glass-border rounded-lg shadow-xl min-w-[140px] flex flex-col z-[9999]"
    >
      {themes.map((t) => (
        <button key={t.id} onClick={() => handleThemeChange(t.id)}>
          <t.icon className="w-3.5 h-3.5" />
          {t.name}
        </button>
      ))}
    </motion.div>
    <div className="fixed inset-0 z-[9998] cursor-default" onClick={() => setShowThemeMenu(false)} />
  </>,
  document.body
)}
```

### Click Outside to Close
Both settings and theme menus have overlay div with `onClick` to close.

---

## Icon List
| Theme | Icon |
|-------|------|
| Neon Holographic | Sparkles |
| Ancient Kingdom | Crown |
| Midnight Code | Moon |
| Deep Ocean AI | Waves |
| Reading Mode | Book |
| Executive | Target |
| Dracula | Gem |
| Bharat Tritya | Castle |

---

## Color Reference (HSL Format)
- **Saffron:** `25 100% 50%` (approx #FF9933)
- **India Green:** `145 75% 38%` (approx #138808)
- **White:** `0 0% 98%`
- **Navy:** `220 50% 8%`
- **Burgundy:** `0 60% 45%`
- **Royal Gold:** `45 80% 55%`
- **Deep Crimson:** `0 60% 45%`
- **Warm Cream:** `35 25% 92%`

---

## Theme Type Definition
```tsx
type ThemeMode = 'tokyo-night' | 'neon-holographic' | 'night-owl' | 'dracula' | 'one-dark' | 'midnight' | 'deep-ocean' | 'obsidian-pulse';
```