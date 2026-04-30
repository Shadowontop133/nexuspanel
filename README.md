# NexusPanel — Website Documentation

> Professional Discord Server Management Platform  
> Static HTML/CSS/JS website — no build step required.

---

## 📁 Project Structure

```
devcheathq/
├── index.html            ← Homepage
├── features.html         ← Full feature list
├── pricing.html          ← Pricing plans + Buy Now buttons
├── demo.html             ← Screenshot/demo gallery
├── dashboard-demo.html   ← Interactive dashboard preview
├── faq.html              ← Frequently asked questions
├── contact.html          ← Contact form
├── assets/
│   ├── css/style.css     ← All styles (dark/purple theme)
│   └── js/main.js        ← Nav, animations, FAQ accordion, form
└── README.md             ← This file
```

---

## 🚀 How to Open the Site

### Option 1 — Direct file (local preview)
Open `index.html` directly in your browser. All links between pages work with relative paths.

### Option 2 — Live Server (recommended for dev)
If you have VS Code + the **Live Server** extension:
1. Right-click `index.html`
2. Click **"Open with Live Server"**
3. Site opens at `http://127.0.0.1:5500`

### Option 3 — Deploy online
Upload all files to any static host:
- **Netlify**: Drag & drop the folder at [app.netlify.com](https://app.netlify.com)
- **Vercel**: `vercel --prod` in the project folder
- **GitHub Pages**: Push to a repo → Settings → Pages → deploy from root

---

## 💳 How to Update Stripe Payment Links

The Buy Now buttons are in `pricing.html`.

Search for `https://buy.stripe.com/placeholder` — there are **3 occurrences**:

| Plan | Button ID | Line (approx.) |
|---|---|---|
| Starter (299€) | `#buyStarterBtn` | ~93 |
| Pro (699€) | `#buyProBtn` | ~115 |
| Premium (1199€) | `#buyPremiumBtn` | ~134 |

**To update:**
1. Open `pricing.html`
2. Find and replace each `https://buy.stripe.com/placeholder` with your real Stripe Payment Link
3. Get your links from [Stripe Dashboard → Payment Links](https://dashboard.stripe.com/payment-links)

Example:
```html
<!-- BEFORE -->
<a href="https://buy.stripe.com/placeholder" ...>Buy Now — 299€</a>

<!-- AFTER -->
<a href="https://buy.stripe.com/test_abc123xyz" ...>Buy Now — 299€</a>
```

---

## 💬 How to Update the Discord Link

All Discord buttons point to `https://discord.gg/` — this is the placeholder.

**Find & replace in all HTML files:**

Search for: `https://discord.gg/`  
Replace with: `https://discord.gg/YOUR_INVITE_CODE`

**Files containing Discord links:**
- `index.html` (3 occurrences — CTA, footer brand, footer social)
- `pricing.html` (1 occurrence — CTA section)
- `features.html` (1 occurrence — CTA section)
- `faq.html` (1 occurrence — Still have questions block)
- `contact.html` (1 occurrence — hero button)
- `dashboard-demo.html` (2 occurrences — top bar + final CTA)

**Quick way (PowerShell):**
```powershell
Get-ChildItem '.\' -Filter '*.html' | ForEach-Object {
  $c = Get-Content $_.FullName -Raw
  $c = $c -replace 'https://discord\.gg/', 'https://discord.gg/YOUR_CODE'
  Set-Content $_.FullName -Value $c -NoNewline
}
```

---

## 🏷️ How to Rename "NexusPanel" Later

If you want to use a different product name:

**PowerShell (one command):**
```powershell
Get-ChildItem '.\' -Filter '*.html' | ForEach-Object {
  $c = Get-Content $_.FullName -Raw
  $c = $c -replace 'NexusPanel', 'YourNewName'
  Set-Content $_.FullName -Value $c -NoNewline
}
```

Also update the demo URL in the mockup browser bars if needed:  
Search for `dashboard.nexuspanel.app` → replace with your real domain.

---

## 🎨 How to Change the Theme Colors

All colors are CSS variables in `assets/css/style.css` at the top:

```css
:root {
  --primary: #7c3aed;        /* Main purple */
  --primary-light: #9d5cf5;  /* Lighter purple */
  --accent: #a855f7;          /* Accent purple */
  --accent-light: #c084fc;   /* Light accent */
  --bg-base: #08080f;         /* Page background */
  --bg-surface: #0f0f1a;     /* Slightly lighter bg */
  --bg-card: #141422;         /* Card background */
}
```

---

## ✅ Audit Checklist

| Check | Status |
|---|---|
| Zero mention of "cheat" | ✅ Clean |
| All CTAs have valid links or placeholders | ✅ Yes |
| Stripe buttons have placeholder links | ✅ `buy.stripe.com/placeholder` |
| Discord links present on every page | ✅ Yes |
| Responsive mobile layout | ✅ CSS media queries in style.css |
| Meta title + description on all pages | ✅ Updated |
| No console JS errors (all guarded with `if`) | ✅ Clean |
| FAQ accordion works | ✅ main.js |
| Contact form has success state | ✅ main.js |
| Counter animations on hero | ✅ main.js |
| Active nav link highlight | ✅ main.js |
| Pages are consistent (nav, footer, theme) | ✅ Same structure |
| Legal links (ToS, Privacy) | ⚠️ Placeholder `#` — add pages when ready |
| GitHub / Twitter social links | ⚠️ Placeholder `#` — add URLs when ready |

---

## 📄 Pages Overview

| Page | Purpose | Key CTA |
|---|---|---|
| `index.html` | Homepage — hero, features, pricing preview | Get Started / View Dashboard |
| `features.html` | All features by category | Get Started / Discord |
| `pricing.html` | Plans + Buy Now Stripe buttons | Buy Now / Contact |
| `dashboard-demo.html` | Interactive dashboard UI preview | Get Started / Discord |
| `demo.html` | Screenshot gallery | Get Started |
| `faq.html` | Q&A by category | Contact / Discord |
| `contact.html` | Contact form + Discord button | Send Message / Discord |

---

## 🛠️ Tech Stack

- **HTML5** — Semantic structure
- **Vanilla CSS** — Custom design system with CSS variables
- **Vanilla JS** — Nav, scroll animations, FAQ, form, counters
- **Font Awesome 6.5** — Icons (CDN)
- **Google Fonts** — Inter + Space Grotesk (CDN)

No frameworks, no build step. Just open and go.

---

*© 2026 NexusPanel. All rights reserved.*
