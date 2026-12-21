# Windhawk Mod Preview

Preview a [Windhawk](https://windhawk.net/) mod's details page, readme and settings from its `.wh.cpp` source, the way Windhawk shows them.

**Live:** https://dan13.me/windhawk-mod-preview/

![Windhawk Mod Preview](public/og-image.png)

## Features

- Load a mod from a link, paste the code, or drop a `.wh.cpp` file (tabs on the start page). Links can be a GitHub file link, a raw link, or a pull request link (`/pull/123`, or `/pull/123/changes#diff-...` to pick a file). A windhawk.net mod page link works too.
- **Details**: the mod's name, version, author, links and description, the Markdown readme, and its metadata (processes, architecture, compiler options, license).
- **Settings**: switches, numbers, text boxes, dropdowns (`$options`), groups, and lists of values or objects, built from the `WindhawkModSettings` YAML. *Show values* lists the setting paths a mod reads (`group.key`, `list[0].key`).
- **Code**: the source with syntax highlighting.
- **Languages**: switch between the translations a mod provides (`@name:de-DE`, `$name:de-DE`, `$options:de-DE`, ...).
- **Edit source**: edit the code next to the preview and watch it update live.
- Share a preview: `https://dan13.me/windhawk-mod-preview/?url=<link to a .wh.cpp>`, add `#settings` or `#code` to open a tab.

Everything runs in the browser; nothing is uploaded.

## Development

```sh
npm install
npm run dev        # http://localhost:5173/windhawk-mod-preview/
npm run typecheck  # vue-tsc
npm run build      # type-check, then build to dist/
npm run preview
```

Built with Vue 3 (Composition API, `<script setup lang="ts">`), TypeScript and Vite.

- `src/lib/parser.ts`: parses the mod source (metadata, readme, settings YAML) into typed fields.
- `src/composables/`: app state (`useModPreview`), the live editor, file drop and toasts.
- `src/components/`: the header, start page, mod page, settings form (`SettingField` renders itself for groups and lists) and code view. Pushing to `master` deploys to GitHub Pages through `.github/workflows/deploy.yml` (in the repository settings, set **Pages > Source** to **GitHub Actions**).

Unofficial tool, not affiliated with Windhawk.

## License

MIT
