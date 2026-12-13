# BLUEPRINT — AI Architectural Design & Building Code Compliance

**BLUEPRINT** is a mobile-first architectural web application that helps homeowners, engineering consultancies, contractors, and real estate developers generate, edit, validate, estimate, and officially export building-code-compliant architectural floorplans — built for the **Oman Building Code** and modularly extensible to global jurisdictions (**Saudi Arabia SBC**, **UAE Dubai**, **UK**, and **USA IRC/IBC**).

## Key Features

- **6 Core Screens** faithful to the BLUEPRINT Cyanotype design language:
  1. **Sign In / Create Account** — Role & default regional building code onboarding.
  2. **Homepage** — Searchable project workspace, Library filters (`All items`, `Saved`, `Collections`), compliance status badges, and municipality notifications.
  3. **Add New Project** — 8 architectural templates (`House`, `Villa`, `Retail Shop`, `Office`, `Living Room`, `Room`, `Kitchen`, `Bathroom`), region/code selector, structured land plot (Krooki) & room specs, and AI prompt input.
  4. **Editing Studio** — Interactive SVG 2D blueprint editor with drag-to-move, resize handles, multi-floor switching (`GF / 1F / 2F`), live setback overlays, architectural furniture, natural-language **AI Refine**, and interactive **3D / AR AI Model** viewer.
  5. **Checkup Screen** — Deterministic regional building code compliance audit, one-click **Auto-Fix**, turnkey **Cost & Material (BOQ) Estimation**, real **PDF / AutoCAD DXF / CSV** exports, contractor tender submission, **Official Municipality Submission** with approval tracking, and review comments.
  6. **Profile** — Default region & building code selector, Metric/Imperial units toggle, submission history, direct messages, subscriptions, and AI credits.

## Running Locally

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```
