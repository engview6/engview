# EngView web

A static version of EngView for GitHub Pages. It reads and saves the same Google Drive registers as the
Streamlit app, through the Apps Script gateway, after a Google sign-in that the script itself checks.

`public/config.json` holds the sign-in client ID and the script address. Neither is a secret. Never add tokens
or real data to this repository. With the file's values empty the site runs in sample mode and saves nothing.

`npm install`, `npm run dev` to try it, `npm test` for the scheduling rules, `npm run build` to create `out/`.
