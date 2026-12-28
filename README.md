# EngView web (in progress)

A static version of EngView for GitHub Pages. View only: Project Management with both Gantt charts.

With `public/config.json` empty it shows made-up sample data. To connect real data, put the Google
sign-in client ID and the Apps Script web-app URL in that file. Neither is a secret: the Apps Script
checks every sign-in against its own allowed-email list. Never add tokens or real data to this repository.

`npm install`, `npm run dev` to try it, `npm test` for the scheduling rules, `npm run build` to create `out/`.
