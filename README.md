# جاهز (Jahiz)

Arabic-first website for **Jahiz**, a service that sets up complete, ready-to-use Discord servers and custom Arabic bots for gamers, streamers, communities and small online sellers.

## Features

- Fully right-to-left Arabic layout, mobile-first (360px and up).
- Package pricing (basic, advanced, pro, monthly maintenance) and an order page that keeps a draft in `localStorage`.
- Pages: home, order, terms, privacy, maintenance, thanks, 404.
- Accessibility: semantic HTML, visible focus, AA contrast tokens, `prefers-reduced-motion` support.
- Dependency-free Node.js static server with clean URLs, `nosniff`, blocked dotfiles and path-traversal protection.

## Run locally

Requires [Node.js](https://nodejs.org/).

```bash
node server.js
```

Then open http://localhost:5320. Set the `PORT` environment variable to use another port.

## Configuration

Set the real Discord invite link in `js/config.js` (`window.JAHIZ_CONFIG.discordUrl`). Every `#discord` link on the site uses it.

## Status

In active development. Built and maintained independently.
