# UI Test Generator

A desktop-focused web app that scans publicly accessible websites for accessibility violations and usability issues. It combines specialized JavaScript libraries with the Gemini API to explain findings in plain English, generate contextual test scenarios, and export a downloadable PDF report.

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

Open [http://localhost:3000](http://localhost:3000) in a desktop browser.

## Usage

1. Enter a public `http` or `https` URL.
2. Click **Scan**.
3. Review accessibility, usability, and broken-link findings.
4. Read Gemini-generated explanations and test scenarios.
5. Click **Download PDF Report** to export results.

## Deployment notes

This app uses Playwright and can take 30–60 seconds per scan. It is best suited for **local or self-hosted** deployment (`npm run build && npm start`).

Serverless platforms like Vercel may hit cold-start and timeout limits because Playwright requires a full Chromium browser at runtime.

## Tech stack

- Next.js 16
- Playwright + axe-core
- Cheerio
- broken-link-checker
- Google Gemini API
- jsPDF
