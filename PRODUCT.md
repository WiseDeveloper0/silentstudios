# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
People hearing about EpistleChat before launch (friends, early adopters, press) who land on the site to find out what it is and whether to sign up. Secondary: anyone checking who Silent Studios Entertainment is, plus existing testers looking for support, privacy, or terms.

## Product Purpose
Marketing site for Silent Studios Entertainment, an upcoming independent app studio. Its job right now is to launch EpistleChat, an iPhone messenger close to finished. Success means a visitor understands EpistleChat in seconds and joins the waitlist.

## Positioning
EpistleChat is an end-to-end encrypted iPhone messenger that pairs private chats with letters worth keeping: letter templates (bouquets, mixtapes, wax seals, time capsules), delivery by Pip the capybara, and communities and lounges. Most messengers treat every message as a disposable bubble. EpistleChat makes some of them keepsakes.

## Operating Context
Static HTML/CSS/JS site, no build step, hosted on Cloudflare Pages from `main`. Copy lives twice: in each `*.html` page and in `content/*.json` (edited with Pages CMS via `.pages.yml`; `assets/content.js` hydrates the page). Waitlist posts to Formspree (`site.json` `waitlist_endpoint`) and the referral Worker (`referral_endpoint`).

## Capabilities and Constraints
- Pages: `index.html` (studio home, with EpistleChat featured first), `epistlechat.html` (the main cinematic product page), `kraylus.html` (finance app, concept stage), `support.html` (searchable FAQ), `privacy.html`, `terms.html`.
- One primary action everywhere: "Join the waitlist", email-only signup.
- EpistleChat is iPhone-only at launch. Memberships (Pro, Max) exist, but pricing isn't public on the site.
- Kraylus is a concept only. Never describe it as built.

## Brand Commitments
- Company name: "Silent Studios Entertainment". Domain silentstudios.online, contact support@silentstudios.online.
- App name: "EpistleChat". Mascot: Pip the capybara.
- Footer tagline "Made quietly." The studio voice is calm, independent, privacy-first.
- References the user supplied (2026-12-08) set the bar: premium, high-end design, interactive, luxury typography, cinematic dark presentation. No "AI slop".

## Evidence on Hand
- Real app screenshots: `assets/epistle/{chats,conversation,letters,new-letter}.webp`. `new-letter.webp` shows "Air mail from OWNER" and should be retaken.
- No testimonials, user counts, press, or ratings. Never invent them. The waitlist count is live from the Worker, with a configured minimum.

## Product Principles
1. EpistleChat leads; the studio is the maker behind it.
2. Show the app doing its job (letters, encryption, Pip) rather than claim it.
3. One action, said one way.
4. Privacy is shown up front, not buried.
5. Stay truthful: no stats or quotes that aren't real.

## Accessibility & Inclusion
Body and nav text ≥4.5:1 contrast, labels ≥11px, motion respects prefers-reduced-motion, works on older iPhones (Safari).
