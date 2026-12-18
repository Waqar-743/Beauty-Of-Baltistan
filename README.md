# Beauty of Baltistan

An interactive collection of six journeys through Gilgit-Baltistan.

- **The Line to K2** follows a red pencil line from Skardu to the summit on an illustrated canvas.
- **Four Seasons** pairs an apricot blossom cover with a scroll-controlled film. Use the walk button or jump between six stops.
- **Skardu Heritage** moves through nine layered scenes with additional reading on places, culture, sport and history. Open Scenes to jump directly to a chapter.
- **Trango Towers**, **Carved in Khaplu** and **Speaking Balti** share an animated 2D viewer in `scenes/`. Choose a scene, swipe or use the arrow keys. Scene notes link to the geographic, historical and language references. Motion follows the system reduced-motion preference.

## Run locally

Run `npm start` from the repository root and open the URL printed in the terminal. The server tries port 5173 first and switches to a free port if needed. No build or dependency installation is required. Serve the whole repository so each story can load the shared fonts and images.

## Artwork

The WebP scenes and transparent foregrounds in `images/` are AI-generated interpretations of real places. The K2 sketchbook is drawn in code. Four Seasons uses the original wide and tall film segments. The optional wind sound on the homepage is synthesized locally using Web Audio.

Use the arrows or swipe across the cover to change scenes. To add a journey, add a link inside the gallery in the root HTML and include a cover image. The original screenshots and unused artwork remain in their source folders for reference.
