# UI Test Generator

A responsive web app that scans publicly accessible websites for accessibility violations and usability issues. It combines specialized JavaScript libraries with the Gemini API to explain findings in plain English, generate contextual test scenarios, and export a downloadable PDF report.

## Features

- **Accessibility scanning** via `@axe-core/playwright`
- **Usability checks** via Cheerio (missing alt text, unlabelled inputs, buttons with no text)
- **Performance metrics** via Playwright (DOMContentLoaded and full load time)
- **Broken link detection** on the submitted page via `broken-link-checker`
- **AI enrichment** via Gemini (plain-English explanations and generated test scenarios)
- **PDF report export**

## Requirements

- Node.js 20+
- A [Google Gemini API key](https://aistudio.google.com/apikey)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Install Playwright Chromium (required for accessibility scans):

```bash
npm run install:browsers
```

2. Configure environment variables:

```bash
cp .env.example .env.local
```

Add your Gemini API key to `.env.local`:

```
GEMINI_API_KEY=your_gemini_api_key_here
```

3. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. Enter a public `http` or `https` URL.
2. Click **Scan**.
3. Review accessibility, usability, and broken-link findings.
4. Read Gemini-generated explanations and test scenarios.
5. Click **Download PDF Report** to export results.

## Deployment (Render)

This app uses Playwright and can take 30–120 seconds per scan. Deploy as a **Docker Web Service** (not a static site or serverless function).

### Files included

- `Dockerfile` — multi-stage build with Chromium for accessibility scans
- `.dockerignore` — keeps the image lean
- `render.yaml` — optional Render Blueprint

### Deploy on Render

1. Push this repo to GitHub or GitLab.
2. In [Render](https://render.com), choose **New → Web Service** and connect the repo.
3. Set **Environment** to **Docker** (Render auto-detects the `Dockerfile`).
4. Add environment variable `GEMINI_API_KEY` with your production key.
5. Use at least the **Starter** plan (512 MB); **Standard (1 GB+)** is recommended for Chromium.
6. Set **Health Check Path** to `/`.
7. Deploy.

Alternatively, use the Blueprint: **New → Blueprint** and point Render at this repo (uses `render.yaml`).

### Local Docker test

```bash
docker build -t ui-test-generator .
docker run --rm -p 3000:3000 -e GEMINI_API_KEY=your_key ui-test-generator
```

Open [http://localhost:3000](http://localhost:3000) and run a scan against `https://example.com`.

### Notes

- Serverless platforms like Vercel may hit cold-start and timeout limits because Playwright requires a full Chromium browser at runtime.
- Render free-tier services spin down after idle; the first request after sleep may be slow.

## Tech stack

- Next.js 16
- Playwright + axe-core
- Cheerio
- broken-link-checker
- Google Gemini API
- jsPDF
