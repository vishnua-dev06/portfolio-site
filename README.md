# Vishnu A — ECE Portfolio

Responsive one-page portfolio with the black and neon mint design from the supplied references. It includes a desktop section sidebar, compact mobile menu, first-visit color intro, pointer-reactive name, custom cursor, animated scroll indicator, moving binary streams, orbiting microcontroller detail, and scroll reveals that never hide content if JavaScript or browser observers fail.

Each project card opens an accessible detail dialog with its illustrated preview, description, technology tags, status, and a verified source link when available. The current project art is CSS generated and can be replaced with real build photos or diagrams when available.

The GitHub Activity section embeds a live contribution calendar from the public `ghchart.rshah.org` image service. It checks for updates every 15 minutes and includes a manual refresh control; the chart may lag behind GitHub's own profile or be temporarily unavailable. The section also loads public repositories and recent public events from GitHub's REST API without a token, with a profile link as the fallback. No contribution totals are hard-coded.

## Preview locally

Open `index.html` in a browser. Google Fonts and live GitHub data need an internet connection; system fonts and the GitHub profile fallback work offline. Or run `npx serve .` from this folder and open the URL it prints.

## Update content

Edit `index.html` to revise profile details, project descriptions, achievements, links, or add project images. Project art is currently CSS generated. Verify academic details and current project links before publishing.

## Files

- `index.html` — page content, project cards, and accessible project dialog
- `styles.css` and `enhancements.css` — original theme, responsive layout, and interactions styling
- `script.js` — navigation, reveal fallback, pointer effects, project dialogs, GitHub data, and animated canvas
- `favicon.svg` — mint terminal mark

This static HTML/CSS/JavaScript project can be hosted on GitHub Pages, Netlify, or another static site host.
