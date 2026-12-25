# Code2Career launch site

React 18, TypeScript, Vite, Tailwind, three.js (React Three Fiber), GSAP ScrollTrigger, Lenis.

```bash
npm install
npm run dev      # local preview
npm run build    # production files in dist/
```

Upload everything inside `dist/` to your hosting. It works at a domain root or in a sub-folder such as `scalive.in/code2career/`.

## Where to change things
- `src/config.ts`: fee, phone, email, address, **batch start date, early fee deadline, WhatsApp number**. Empty values stay hidden on the page.
- `src/curriculum.ts`: subjects and months.
- `src/story/timeline.ts`: the film. Captions, camera shots, and when each thing happens.
- `src/scene/`: figures, building, furniture, lighting.

`public/stills/` is shown while the 3D loads, and in place of it for visitors who have reduced motion switched on or no WebGL.
After deploying, set `og:image` in `index.html` to the full address (`https://.../og.jpg`), or WhatsApp will not show the preview picture.

## Live site
Every push to `main` builds the site and pushes it to the `gh-pages` branch, which GitHub Pages serves at https://harsh-gupta07.github.io/code2career/ (`.github/workflows/deploy.yml`).

## Credits
- People: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, MIT licence (`public/people/LICENSE-Rocketbox.md`), converted with `tools/convert-people.cjs`.
- Fonts: Bricolage Grotesque, Plus Jakarta Sans and Kalam, under the SIL Open Font Licence, via Fontsource.
