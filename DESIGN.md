---
name: Silent Studios Entertainment
description: The night sorting room. A wall of black pigeonholes under one indigo lamp, where each section is a lit slot.
colors:
  ink: "#07060d"
  ink-2: "#0c0a16"
  ink-3: "#14111f"
  mullion: "#1d1a2b"
  rule: "rgba(239, 230, 214, 0.1)"
  rule-strong: "rgba(239, 230, 214, 0.2)"
  paper: "#efe6d6"
  paper-dim: "rgba(239, 230, 214, 0.74)"
  paper-faint: "rgba(239, 230, 214, 0.6)"
  lamp: "#6e66ff"
  lamp-hi: "#aaa5ff"
  lamp-deep: "#2a2478"
  lamp-glow: "rgba(110, 102, 255, 0.34)"
  wax: "#3d33c9"
  wax-hi: "#7f78ff"
  letter-ink: "#2a2234"
  error: "#ffb8b8"
typography:
  display:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(3.4rem, 9vw, 6rem)"
    fontWeight: 500
    lineHeight: 0.94
    letterSpacing: "-0.025em"
  seal-line:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(2.5rem, 6.4vw, 5.6rem)"
    fontWeight: 500
    lineHeight: 0.98
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(2.3rem, 5.2vw, 4.25rem)"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline-sm:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(1.9rem, 3.6vw, 2.9rem)"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.02em"
  tagline:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(1.35rem, 2.2vw, 1.75rem)"
    fontWeight: 400
    lineHeight: 1.25
  title:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(1.3rem, 1.8vw, 1.55rem)"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  manifest-name:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(1.9rem, 3.6vw, 3rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  lede:
    fontFamily: "Hanken Grotesk, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "clamp(1.05rem, 1.4vw, 1.2rem)"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Hanken Grotesk, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  control:
    fontFamily: "Hanken Grotesk, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.005em"
  fine:
    fontFamily: "Hanken Grotesk, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  rail-label:
    fontFamily: "Hanken Grotesk, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.32em"
rounded:
  slot: "2px"
  paper: "3px"
  envelope: "4px"
  pane: "6px"
  panel: "8px"
  field: "18px"
  pill: "999px"
spacing:
  gutter: "clamp(20px, 5vw, 56px)"
  rail: "clamp(28px, 4vw, 56px)"
  max: "1240px"
  header: "68px"
  bay-top: "clamp(96px, 12vw, 168px)"
  bay-bottom: "clamp(80px, 10vw, 136px)"
  head-gap: "clamp(48px, 6vw, 84px)"
  ledger-column: "clamp(24px, 4vw, 56px)"
  stack: "22px"
components:
  button-lamp:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "0 26px"
    height: "52px"
  button-lamp-hover:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
  button-line:
    backgroundColor: "rgba(7, 6, 13, 0.3)"
    textColor: "{colors.paper}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "0 26px"
    height: "52px"
  button-line-hover:
    backgroundColor: "rgba(239, 230, 214, 0.05)"
  button-sm:
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "42px"
  waitlist-row:
    backgroundColor: "rgba(7, 6, 13, 0.78)"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "6px"
  input:
    backgroundColor: "rgba(7, 6, 13, 0.6)"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "52px"
  nav-link:
    textColor: "{colors.paper-dim}"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
  ledger-entry:
    textColor: "{colors.paper-dim}"
    padding: "22px 0 28px"
  ledger-row:
    textColor: "{colors.paper-dim}"
    padding: "24px 0 26px"
  manifest-row:
    textColor: "{colors.paper}"
    typography: "{typography.manifest-name}"
    padding: "16px 0 18px"
  rail-label:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper-faint}"
    typography: "{typography.rail-label}"
    padding: "10px 0"
---

# Design System: Silent Studios Entertainment

<!-- impeccable:design-map -->
Name: Silent Studios Entertainment
Colors: primary: lamp #6e66ff; secondary: wax #3d33c9; neutral: ink #07060d; primary: lamp-hi #aaa5ff; primary: lamp-deep #2a2478; primary: lamp-glow rgba(110, 102, 255, 0.34) (+11 more in the sidecar)
Fonts: Bodoni Moda (display, seal-line, headline, headline-sm, tagline, title, manifest-name); Hanken Grotesk (lede, body, control, fine, rail-label)
Spacing: gutter clamp(20px, 5vw, 56px), rail clamp(28px, 4vw, 56px), max 1240px, header 68px, bay-top clamp(96px, 12vw, 168px), bay-bottom clamp(80px, 10vw, 136px), head-gap clamp(48px, 6vw, 84px) (+2 more in the frontmatter)
Radius: slot 2px, paper 3px, envelope 4px, pane 6px, panel 8px, field 18px (textareas), pill 999px
North Star: "The Night Sorting Room"
Rules:
- The One Lamp Rule. Indigo is light, not paint.
- The Ink and Paper Rule. The site palette is ink, paper and the lamp.
- The Lit Word Rule. Each headline may turn one phrase italic, weight 400, in lamp-hi ("Epistle*Chat*", "Sealed before it *leaves your hands.*").
- The No Eyebrow Rule. Nothing sits above a headline.
- (+1 more)
Elevation:
- Slot recess: inset 0 10px 14px -6px rgba(0,0,0,0.9), inset 0 -1px 0 rgba(239,230,214,0.05)
- Lamp button: 0 10px 30px -10px rgba(110,102,255,0.55), inset 0 0 0 1px rgba(255,255,255,0.2)
- Phone: 0 40px 80px -30px rgba(0,0,0,0.9), 0 30px 120px -40px rgba(110,102,255,0.55)
- Paper: 0 60px 120px -50px rgba(110,102,255,0.75), 0 30px 60px -30px rgba(0,0,0,0.9)
- Wax: drop-shadow(0 3px 3px rgba(0,0,0,0.55))
- Focus halo: 0 0 0 4px rgba(110,102,255,0.22–0.25)
Don't:
- Don't put a label, kicker or eyebrow above a headline; section names go on the rail.
- Don't use cards with icons, or glass feature cards over a dark gradient.
- Don't fill buttons, panels or backgrounds with indigo; the lamp is light.
- Don't add ornament beyond the postmark, or use the wax seal anywhere nothing is being sealed.
- Don't slide, fly in or bounce content into view; the spring belongs to the seal press alone.
- Don't add a second accent hue or bring back the burgundy/pink palette.
- Don't borrow colors from the recreated app screens for site chrome.
- Don't use stock imagery; show real app screenshots in the phone frame.
- Don't vary the action's wording ("Sign up", "Get early access", "Notify me").
Map: assets/wax-seal.svg
Map: assets/demos.css
Full: .impeccable/design-full.md (read a section when you need its detail)
