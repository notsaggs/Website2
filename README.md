# Website2

My website, made with three.js: https://notsagxyz.github.io/Website2/

<p align="center"><a href="https://notsagxyz.github.io/Website2/"><img src="media/share.jpg" width="100%" alt="The first screen of the site: notsag in big white letters over black, with my projects drifting around it"></a></p>

Every scroll goes through the hole of a letter and into the next project.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5188. `npm run build` updates `site.js`.

| File | What it does |
|---|---|
| `src/main.js` | Scroll, pointer, text and the order of each frame |
| `src/scenes.js` | The seven scenes |
| `src/type.js` | Letters that change width while they move |
| `src/look.js` | Light, blur, broken blocks and grain |
| `src/sound.js` | Sounds, made by the browser. Off by default |

Without WebGL it turns into a normal page with the same content.

## Credits

- Font: [Archivo](https://github.com/Omnibus-Type/Archivo) (OFL).
- Sackboy belongs to Sony Interactive Entertainment and is used only for illustration. It will be removed on request.
- LittleBigPlanet belongs to Sony Interactive Entertainment, The Sims to Electronic Arts and Minecraft to Mojang. This site is not affiliated with any of them.
