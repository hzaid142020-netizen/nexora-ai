# Nexora AI — AI Tools Directory

Nexora AI is a responsive, static website for discovering and comparing AI tools. It is built with HTML, CSS and vanilla JavaScript.

## Live website
https://nexora-ai-inky-three.vercel.app/

## Run locally
1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` with VS Code Live Server, or open it directly in a browser.
4. No npm install, framework build, database or backend is required for the current static features.

## Main features
- Search 24 AI tools and browse by category.
- Sort tools and save favourites in browser local storage.
- Open individual tool information pages with provider links.
- Compare tools side by side.
- Use the interactive AI Tool Finder and beginner Start Here guide.
- Read practical guides for students, developers and small businesses.
- Discover related tools from individual tool pages.
- Save private, browser-local ratings and feedback on tool pages. Feedback is not published or sent to a server.
- Responsive layout, keyboard search shortcut and reduced-motion styling.

## Project structure
- `index.html` — homepage and AI tool directory
- `404.html` — branded not-found page
- `assets/style.css` — site styling and responsive layouts
- `assets/data.js` — directory data for the 24 tools
- `assets/app.js` — search, categories, sorting and favourites
- `assets/related-tools.js` — related-tool recommendations on tool pages
- `assets/ratings-feedback.js` — browser-local ratings and feedback
- `assets/og-cover.svg` — social sharing image
- `tools/` — individual AI tool information pages
- `pages/` — About, Contact, Privacy, Terms, Affiliate Disclosure, Compare, Guides, Tool Finder, Start Here and editorial guides
- `sitemap.xml` and `robots.txt` — search engine discovery
- `build-seo.js` — read-only structural SEO audit; it does not modify website files

## Important limitations
- The current site is static. It has no user accounts, server-side database, admin dashboard, server form processing, public review aggregation, analytics, subscriptions or payment processing.
- The tool suggestion form opens a pre-filled email draft in the visitor's email application; it does not submit directly to a server.
- Favourites, ratings and feedback are stored only in the visitor's browser.
- Tool features, availability and prices can change. Check official provider pages for current details.
- Affiliate links, sponsored placements and advertising must only be added after the relevant programs approve the site and all required disclosures and policies are in place.

## SEO audit
Run `node build-seo.js` from the project root to check the tool pages, metadata, canonical URLs, structured data and sitemap coverage. This audit script is read-only and does not regenerate or overwrite site files.
