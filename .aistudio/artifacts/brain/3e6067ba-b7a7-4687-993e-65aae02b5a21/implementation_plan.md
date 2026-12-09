# MyTennisPal — Conversion-Focused Landing Page

MyTennisPal is a minimalist, athletic, conversion-focused landing page for **mytennispal.tech**, your personal AI tennis coach. Built with a deep navy (`#0B1B36`) foundation, crisp white and cool grey surfaces, and distinctive tennis lime (`#A5EB00`) accents, it communicates tennis performance intelligence and guides players directly to the live platform.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Revised per your feedback: the build is strictly focused on the **landing page** for `mytennispal.tech`, removing the standalone live AI coaching workspace and backend server while keeping every landing section and the interactive showcase intact.

- **Confirmed Decision 1 — Landing Page Scope Only**: No standalone Gemini analyzer workspace or backend server will be built inside this project. Primary conversion CTAs (**Get Started** and **Start Improving**) connect players to `https://mytennispal.tech` (via direct launch or an optional quick-start/waitlist modal for upcoming features).
- **Confirmed Decision 2 — Honest Feature Availability Labeling**: Inside **Your game. Understood like never before.**, features live on the external platform (**AI Tennis Coaching** and **Performance Analysis**) are transparently labeled **Live on mytennispal.tech**, while longer-term roadmap capabilities (**Personalized Progress** and **Smarter Training**) are clearly labeled **Upcoming** using clean unboxed typographic metadata.
- **Confirmed Decision 3 — Split Hero Composition**: Copy and CTAs sit on the left (`Play Smarter. Improve Faster.`), paired on the right with realistic on-court tennis photography and a layered product UI mockup displaying performance insights and coaching cues.
- **Confirmed Decision 4 — Interactive Product Showcase**: The showcase features switchable match and session tabs (`Singles Match`, `Serve & Return`, `Baseline Rally`) that dynamically update court-zone placement visuals, tabular performance metrics, and AI-generated coaching feedback previews.

---

### 1. Overview & Core Concept

- **What It Does**: Presents MyTennisPal's core positioning—*Your personal AI tennis coach*—through a disciplined editorial flow, interactive product UI previews, and clear conversion paths to `mytennispal.tech`.
- **Target Audience / Persona**: Competitive club players, recreational athletes, and tournament competitors looking for clear, actionable match and stroke feedback.
- **Key Value**: Establishes instant sports-tech credibility with zero fabricated testimonials, numbers, or generic AI startup tropes, converting visitors into active users on `mytennispal.tech`.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Top Navigation & Split Hero**: A clean 3-zone header (`MyTennisPal` wordmark, concise single-line links for `Features`, `How It Works`, `Showcase`, `About`, and one `Get Started` action) leads into the split hero (`Play Smarter. Improve Faster.`). **Discover How It Works** scrolls smoothly to the 3-step breakdown; **Get Started** links players to `mytennispal.tech` (with an optional early-access notification modal for upcoming tools).
  2. **Core Promise Strip**: Directly beneath the hero, *"Everything you need to become a better tennis player."* anchors three concise statements: *Understand your performance.*, *Identify your weaknesses.*, and *Improve with personalized AI insights.*
  3. **Features Grid (`Your game. Understood like never before.`)**: Four crisp cards with subtle 1px borders, minimal shadows, and unboxed status labels covering **AI Tennis Coaching**, **Performance Analysis**, **Personalized Progress**, and **Smarter Training**.
  4. **How It Works (`01 — Play`, `02 — Analyze`, `03 — Improve`)**: A horizontal three-column progression on desktop that stacks cleanly vertically on mobile, connected by subtle court-line geometric dividers.
  5. **Interactive Product Showcase**: Visitors switch across three realistic tennis sessions (`Singles Match`, `Serve & Return`, `Baseline Rally`) to inspect an interactive court-zone visualization, tabular shot metrics, and corresponding AI coaching feedback.
  6. **Final CTA & Quiet Footer**: A deep navy `#0B1B36` closing band (*"Your next level starts on the court."*) drives final conversion with a tennis-lime **Start Improving** CTA, followed by a clean footer with MyTennisPal logo, navigation links, social links, and accessible modal views for **About**, **Contact**, **Privacy Policy**, and **Terms of Service**.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Minimalist sports technology and modern tennis culture—clean architectural whitespace, subtle court-line geometry, single-elevation cards, and zero pill-badge clutter.
  - *Color Palette & Mood*:
    - Primary Brand / Dark Canvas (`--brand-navy`): `#0B1B36`
    - Accent (`--brand-lime`): `#A5EB00` (paired with `#0B1B36` ink on lime buttons for crisp WCAG AA contrast)
    - Dominant Background (`--background`): `#FFFFFF` alternating with light neutral `#F5F7FA`
    - Borders & Dividers (`--border`): `#E2E8F0` (hairline 1px borders)
    - Text Hierarchy: `#0B1B36` (headings) and `#334155` / `#64748B` (body prose and metadata)
  - *Typography & Hierarchy*:
    - Display & Section Headings: `Outfit` (`600`–`700`, tight tracking, `text-wrap: balance`, hero scale `clamp(2.25rem, 4vw, 3.75rem)`)
    - Body & Controls: `Plus Jakarta Sans` (`400`–`600`, `15px–16px`, `1.6` line-height)
    - Showcase Telemetry & Metrics: `JetBrains Mono` with `tabular-nums` for aligned percentages, speeds, and shot counts.

- **Interactive Feedback & Motion**:
  - Smooth anchor scrolling, crisp 150–200ms hover transitions on cards and buttons, instant tab switching in the Product Showcase, accessible focus rings (`focus-visible`), and `prefers-reduced-motion` support.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Pure Static Frontend Architecture**
  - *Chosen Approach*: Build as a fast, responsive Vite + React + Tailwind CSS single-page landing site with zero backend API dependencies.
  - *Why*: Matches your requirement to build only the landing page while keeping load times near-instant and deployment effortless since the product itself lives on `mytennispal.tech`.
  - *Alternatives Considered*: Hosting a duplicate coaching backend here was removed to avoid redundant tooling outside the landing page scope.

- **Decision 2 — Interactive Showcase Tabs Without Backend Coupling**
  - *Chosen Approach*: Power the Product Showcase dashboard mockup with curated, domain-authentic tennis telemetry datasets switched client-side across three match/training scenarios.
  - *Why*: Lets visitors experience how MyTennisPal presents shot placement, consistency trends, and AI coaching cues right on the landing page with zero latency.
  - *Alternatives Considered*: A static screenshot image was passed over in favor of crisp vector charts and real interactive tabs that scale cleanly across desktop and mobile.

- **Decision 3 — Unboxed Status Metadata & Zero Fabricated Proof**
  - *Chosen Approach*: Render availability markers (`Live on mytennispal.tech` and `Upcoming`) as quiet typographic kickers, and exclude any invented user counts, ratings, partnerships, or testimonials.
  - *Why*: Preserves high-trust athletic brand polish and complies strictly with credibility constraints.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌──────────────────────────────────────────────────────────────────────┐
│                   MyTennisPal Landing Page (React SPA)               │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │               3-Zone Top Navigation Bar                        │  │
│  │       (MyTennisPal Wordmark · Section Links · Get Started)     │  │
│  └───────────────────────────────┬────────────────────────────────┘  │
│                                  │ smooth scroll / external launch   │
│  ┌───────────────────────────────▼────────────────────────────────┐  │
│  │                     Editorial Landing Flow                     │  │
│  │  1. Split Hero (Copy + Court Photo + Layered Performance Card) │  │
│  │  2. Core Promise Strip (3 Benefit Statements)                  │  │
│  │  3. Features Grid (4 Cards · Available vs. Upcoming Labels)    │  │
│  │  4. How It Works (01 Play · 02 Analyze · 03 Improve)           │  │
│  │  5. Interactive Product Showcase (3 Switchable Match Tabs)     │  │
│  │  6. Final CTA Banner (Deep Navy + Tennis Lime Action)          │  │
│  └───────────────────────────────┬────────────────────────────────┘  │
│                                  │                                   │
│  ┌───────────────────────────────▼────────────────────────────────┐  │
│  │                Footer & Interactive Info Modals                │  │
│  │   (Nav Links · Social Links · About/Contact/Privacy/Terms)     │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ CTA Links ("Get Started" / "Start Improving")
                                   ▼
                        https://mytennispal.tech
```

- **Data Model & State**:
  - **Showcase Match Profiles**: Curated client-side dataset for three realistic sessions (`Singles Match · Hard Court`, `Serve & Return Session`, `Baseline Rally Focus`), containing court-zone distribution values, key tennis KPIs, trend series, and AI coaching recommendations.
  - **UI State**: `activeShowcaseTab` (`'singles' | 'serve' | 'baseline'`), `activeModal` (`'about' | 'contact' | 'privacy' | 'terms' | 'waitlist' | null`), `mobileMenuOpen`, and `waitlistEmail` (with client-side validation and confirmation feedback for upcoming features).

- **Interactive Component & State Mapping**:
  - **Navigation & Hero Actions**: Smooth-scroll links for `#features`, `#how-it-works`, and `#showcase`; primary CTAs link directly to `https://mytennispal.tech` with clean external-link handling.
  - **Upcoming Feature Waitlist**: Clicking an **Upcoming** feature's notification trigger opens an inline-validated early-access dialog with immediate confirmation state.
  - **Product Showcase Tabs**: Switching tabs updates the SVG court-placement heatmap/zones, tabular metrics, and AI coaching insight card cleanly without layout shift.
  - **Footer Modals**: Clicking **About**, **Contact**, **Privacy Policy**, or **Terms of Service** opens clean, keyboard-accessible modal dialogs (`Escape` to close, focus management) so there are zero dead links.

- **Key Sequences & Integrations**:
  - **Visual Assets**: High-resolution on-court tennis photography generated cleanly as a bundled local asset (`16:9` / `4:3` court action) paired with crisp inline SVG court geometry and performance charts.
  - **SEO & Social Cards**: Tailored `<title>`, `<meta name="description">`, OpenGraph, Twitter Card tags, and Schema.org `WebApplication` JSON-LD configured in `index.html`.
