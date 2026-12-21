# AutoPulse

- Show a private preview and a brief Danish summary. Wait for explicit GO before publishing or pushing unless the user already authorised release.
- Keep personal images, dashboard configuration, real entity IDs, generated bundles, dependencies and temporary files out of Git. Use the anonymous vehicle fixture for the English README screenshot.
- Build with `node scripts/build.mjs`. Run `node --test tests/*.test.cjs` and `python tests/browser.py` with Playwright and Chromium. Pass `--preview` to refresh the screenshot when the card changes.
- Preserve the confirmation and read-only behaviour of vehicle controls. Test against mocks only.
- Update CHANGELOG.md and include the version in the PR and merge titles. Honour main protection and required checks. Follow publication through verification of the single autopulse-card.js release asset. Clean up after the release and report the link, results and any limitations in Danish.
