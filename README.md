<div align="center">

# ❄ Frosted Window

**An interactive New Year postcard behind a WebGL frosted window**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebGL2](https://img.shields.io/badge/WebGL2-GLSL-9C1731?style=for-the-badge&logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](#netlify)
[![MIT License](https://img.shields.io/badge/License-MIT-E3B341?style=for-the-badge)](LICENSE)

*Wipe away the frost to see an Alpine village at blue hour. Write a greeting in the window and share it as a link.*

</div>

---

## ✨ Highlights

- Frosted glass refracts the village panorama, with branching ice crystals growing along the frame.
- Drag across the pane to reveal the view and lettering. Water beads catch the light along the cleared trail as ice grows back from its edges.
- Edit the headline, recipient, message, and amount of frost in the live preview. The draft is saved in the browser.
- Send a link with the finished greeting. Recipients can still wipe or clear the glass.
- Mouse, touch, and keyboard input, reduced-motion support, and a static view when WebGL2 is unavailable.

## 🪟 Use the postcard

| Control | Action |
| --- | --- |
| Drag on the glass | Wipe away frost with a mouse, finger, or pen |
| Arrow keys with focus on the glass | Move the brush and wipe frost |
| **Clear glass** | Reveal the entire view and greeting |
| **Restore frost** | Reset the pane to the chosen frost coverage |
| **Pause motion** | Pause outdoor snow and refreezing while keeping manual controls active |
| **Edit greeting** | Open the live editor |
| **Escape** | Close the editor |

## 💌 Share a greeting

1. Open the published site and customise the postcard in **Edit greeting**.
2. Select **Copy postcard link**. If you use a URL shortener, paste the complete copied address so it keeps the greeting parameters.
3. Open the link to preview what the recipient sees. It opens with the chosen greeting and fresh frost.

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Interface | React 19, TypeScript 5.9, Lucide React, CSS |
| Rendering | Native WebGL2, GLSL, Canvas 2D texture generation |
| State | Browser localStorage and URL query parameters |
| Build | Vite 8, npm, Node.js 24.14.0 |
| Hosting | Netlify or Cloudflare Pages |

## 🧱 Architecture

React handles the controls, editing, and sharing. The shader samples the panorama, a generated ice-crystal texture, the greeting texture, and a two-channel thaw field. Temperature changes clarity, and moisture controls bead highlights and refraction. The edges of the cleared track lose heat faster than its centre.

The renderer caps its drawing buffer at about 1.45 megapixels and targets 30 frames per second. It uses a portrait crop on narrow screens, loads the editor on demand, and stops drawing in hidden tabs. A paused scene or a reduced-motion preference uses redraws on interaction. The greeting remains available as HTML for assistive technology and the static fallback.

## 🗂️ Project Structure

```text
react-webgl-frosted-window/
├── public/
│   ├── fonts/          # Prata and Inter with licenses
│   ├── views/          # Desktop and portrait WebP panorama
│   └── window.svg
├── src/
│   ├── card/           # Greeting editor, drafts, and share links
│   ├── glass/          # WebGL material, texture generation, and thaw simulation
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .node-version
├── netlify.toml
├── wrangler.jsonc
└── vite.config.ts
```

## 🚀 Local Development

Use the Node.js version pinned in [`.node-version`](.node-version).

```bash
npm ci
npm run dev
```

`npm run typecheck` checks TypeScript. `npm run build` also checks types and builds the site into `dist/`. Use `npm run preview` to serve that build locally.

## 🌐 Deployment

### Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

Push the project to GitHub. In Netlify, choose **Add new project** → **Import a Git repository**, connect GitHub, and select the repository and production branch.

| Netlify setting | Value |
| --- | --- |
| Base directory | Leave blank for a standalone repo. Set `react-webgl-frosted-window` when the project is inside a larger repo. |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `24.14.0` from `.node-version` |

The build and publish settings come from [`netlify.toml`](netlify.toml). Choose **Deploy** and open the assigned site address to create shareable postcards. [Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

### Cloudflare Pages

[![Open Cloudflare Pages](https://img.shields.io/badge/Deploy_to-Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://dash.cloudflare.com/?to=/:account/workers-and-pages)

Choose **Create application** → **Continue to Pages** → **Import an existing Git repository**. Select the repository and the branch you publish from.

| Pages setting | Value |
| --- | --- |
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Leave blank for a standalone repo. Set `react-webgl-frosted-window` when the project is inside a larger repo. |

Choose **Save and Deploy**. The Pages output directory is also declared in [`wrangler.jsonc`](wrangler.jsonc). [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)

## 🖼️ Credits

The Alpine village was generated with OpenAI ImageGen in text-to-image mode. The [desktop](public/views/alpine-village.webp) and [portrait](public/views/alpine-village-portrait.webp) WebP assets use the same view.

<details>
<summary>Panorama generation prompt</summary>

Create a single photorealistic winter panorama for an interactive WebGL New Year window. A clear, unobstructed view from a slightly elevated chalet across an Alpine village during deep blue hour. A winding snow-covered lane leads between old timber-and-stone houses and down towards a slender church bell tower, with dark spruce woodland and pale alpine peaks behind. Warm honey light in a few windows, two understated strands of incandescent fairy lights in the village square, natural snow on tile and timber roofs, blue shadows, a little winter haze at the horizon. Frame as a wide cinematic landscape with the tower and most inviting warmly lit houses just right of center, still inside the middle forty percent so a vertical crop works. Keep the upper-left sky and distant trees darker and quieter for a greeting that will be composited later. Real camera optics, clear shapes at reduced size, beautiful snow texture, subtle film color, restrained festive mood. The landscape fills the frame. Show the outdoors directly with no foreground window, frame, glass, frost overlay, vignette graphic, text, labels, watermark, people, or fireworks.

</details>

Prata supplies the display lettering and Inter is used for the interface. [Prata license](public/fonts/Prata-OFL.txt) · [Inter license](public/fonts/Inter-LICENSE)

## 📄 License

The application code is [MIT](LICENSE). The typefaces are covered by their license files.
