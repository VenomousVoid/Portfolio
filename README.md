# VENOMOUS VOID

An interactive developer portfolio where a living black symbiote liquid reacts to the cursor.

Live demo: [VenemousVoid](https://venomous-void.vercel.app)

Tech stack: React, Vite, TypeScript, Tailwind CSS, Three.js, GSAP.

## How it works

The venom graph uses CPU physics to simulate clusters of nodes with cursor repulsion.
GPU metaball rendering and a glossy GLSL shader create its liquid appearance.
Canvas2D fallback and reduced-motion support are included.
Open the debug panel with `?debug=1` or the D key.

## Getting started

```sh
npm install
npm run dev
npm run build
npm run preview
```

## Editing content

Portfolio content lives in `src/data`. Fluid defaults live in the graphics config.
