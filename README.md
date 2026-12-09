# Beauty of Baltistan

A curated collection of independent `4K` multi-plane 2.5D parallax storytelling websites celebrating the landscapes, heritage, culture, and seasons of Gilgit-Baltistan.

## Independent Websites in This Collection

| Site | Path | Description |
| --- | --- | --- |
| **Beauty of Baltistan (Home)** | `/` | Main collection landing page introducing each independent build |
| **Skardu: Heritage, Culture, Sports & Independence** | `/skardu-heritage/` | Six-scene `4K` parallax story covering Kharpocho Fort, Shigar Fort, Manthal Buddha Rock, Balti *Ghaspa* sword dance, freestyle mountain polo, Sarfaranga Rally, and August 14, 1948 liberation |
| **Four Seasons of Gilgit-Baltistan** | `/seasons-of-gb/` | Six-scene `4K` parallax story with season-reactive flowing petals, golden autumn leaves, and falling winter snow across Skardu, Khaplu, Shigar, Hunza, and Deosai |

## Local Preview

```bash
npm start
```

Open `http://localhost:5173/` for the main landing page, `http://localhost:5173/skardu-heritage/` for Skardu Heritage, or `http://localhost:5173/seasons-of-gb/` for Four Seasons of Gilgit-Baltistan.

## Adding More Websites

Each website lives in its own self-contained subdirectory (`<site-slug>/index.html`, `styles.css`, `app.js`, `assets/`). To add a new Gilgit-Baltistan site, drop its folder at the repository root and add a new showcase section in `index.html`.
