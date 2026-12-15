# THE ART OF AUTOMOTIVE (AOA)

A scroll-choreographed luxury automotive studio showcase built with React, TypeScript, Tailwind CSS v4, GSAP (ScrollTrigger + MotionPathPlugin), and Lenis smooth scrolling.

## Features
- **Hero Reveal**: Pinned scroll car glide, proportional spoke-wheel rotation, headlight illumination mask over typography, velocity-reactive SVG light trails, and desktop mouse parallax.
- **About AOA**: Circular clip-path expansion from the orange sun, 3-layer scroll crossfade gallery, and animated counters.
- **Services & Collection**: Sticky stacking service cards with custom SVG metallic artwork and a pinned horizontal-scroll vehicle showcase with parallax numerals and 3D perspective tilt.
- **The Drive & Engineering**: GSAP MotionPath circuit route with milestone popups and an interactive 3-layer exploded car schematic with rolling digital odometer readouts.
- **Cinematic Experience & Global HUD**: Scroll-driven dark-mode theme transition (`#F5F1EA` to `#111111`), tunnel-vision zoom, opposite-direction marquees, top progress bar, right-edge speedometer (`0–300 km/h`), rolling section counter (`01 / 11`), and reduced-motion accessibility fallbacks.

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start development server**
   ```bash
   npm run dev
   ```

3. **Type-check & production build**
   ```bash
   npm run lint
   npm run build
   ```

## Swapping Photography
All image assets are centralized in `src/config/images.ts` so you can replace any path or URL in one place.
