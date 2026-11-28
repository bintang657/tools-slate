# Tools Slate

Tools Slate is a React 19 + Vite web app that collects practical developer, productivity, media, and lookup tools in one interface.

**Live site:** https://tools-slate.vercel.app  
**Repository:** https://github.com/bintang657/tools-slate

## Requirements

- Node.js 22 (recommended; CI uses Node.js 22)
- npm
- A Gemini API key to enable Slate AI

## Local development

```bash
npm ci
npm run dev
```

Create a local `.env.local` file for server-side environment variables:

```dotenv
GEMINI_API_KEY=your_gemini_api_key
# Optional; defaults to gemini-2.5-flash
GEMINI_MODEL=gemini-2.5-flash
# Optional; defaults to ssave
SOCIAL_DOWNLOADER_PROVIDER=ssave
```

Never put provider secrets in `VITE_*` variables or commit them. Configure production secrets in the Vercel project settings.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run Node.js test suite |
| `npm run build` | Build production assets |
| `npm run preview` | Preview the production build locally |

## API routes

- `POST /api/ai-slate` — Gemini-backed streaming chat. Requires `GEMINI_API_KEY`.
- `GET /api/cert-transparency?domain=example.com` — certificate transparency lookup via crt.sh.
- `POST /api/social-download` — extract supported TikTok/Instagram media metadata through the configured provider.
- `GET /api/social-download?id=...&type=...` — stream a previously extracted media format.

The API routes apply input validation, response limits, timeouts, and per-process in-memory rate limits. In-memory limits are best-effort and are not shared between serverless instances. For stronger production-wide quotas, use a shared rate-limit store and trusted platform identity headers.

## Custom hero background

The hero background can be customized independently of the hero video.

1. Add your image to `public/media/hero-background.jpg` (create the directory if needed).
2. In `src/style.css`, find `--slate-hero-background` near the end of the file.
3. Change `none` to `url('/media/hero-background.jpg')`.
4. Run `npm test` and `npm run build`.

Example:

```css
:root {
  --slate-hero-background: url('/media/hero-background.jpg');
}
```

The video remains a separate foreground layer. Use a compressed WebP/AVIF image where practical to keep the initial page payload small.

## Deployment

The project is configured for Vercel. Import the GitHub repository, use the Vite framework preset, and set the environment variables above in Project Settings → Environment Variables. Deploy a preview first, verify API routes and the responsive layout, then promote the deployment.

## Security and contribution notes

- Keep secrets server-side and rotate any key that was ever committed.
- Do not turn the API Workbench into an unrestricted server-side URL proxy; that can introduce SSRF.
- Treat third-party provider responses as untrusted input.
- Check licensing and attribution before adding media assets.
- Add regression tests for every API behavior change.

See [docs/maintenance-roadmap.md](docs/maintenance-roadmap.md) for the current improvement plan.
