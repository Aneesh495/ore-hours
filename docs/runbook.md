# Operator runbook

## Build and play

Use Node 24.21.0, npm, Git and a locally installed Chromium or Chrome browser. The runtime HTML embeds all assets. For tests, `CHROME` can point to a different Chromium executable. The browser suite starts a fresh profile with networking disabled.

```sh
npm run bootstrap
npm run build
npm test
npm run demo
npm run browser
```

Open `dist/Ore-Hours.html`. The browser test writes screenshots and a report to `dist`. It exercises a keyboard, a simulated gamepad, actual audio playback, an authored challenge and a charter. The suite uses a temporary profile and closes the browser on failure.

## Recovery

If the active checkpoint fails validation the browser reads the other slot. A failed write leaves the prior pointer in place. If storage is unavailable or another tab took ownership, export the current session. Close the second tab and reload the active checkpoint. To use an exported copy, import it and confirm the displayed relation. A stale copy can lose recent progress. There is no automatic merge.

If both slots are damaged, keep the exported backup and open a fresh profile. The browser may use a different storage origin when the file moves. Import the backup there. A future timestamp suspends offline credit until the wall clock catches up. Paused saves intentionally gain no production.

## Reproduction

Use a clean checkout. Keep previous evidence in a separate directory by setting `EVIDENCE` for the campaign, browser suite and verifier. A fresh directory avoids stale files.

```sh
node node_modules/playwright-core/cli.js install firefox webkit
npm run acceptance
npm run browser:all
npm run verify
```

The verification command replays captured results against the source revision in the manifest. A changed source file or missing case fails verification. A failed run should be retained separately before retrying. `node tools/cli.js replay FILE` checks one trace. The CLI emits a typed error with a nonzero status on invalid input.

## Preview packaging

The release workflow accepts the version tag and its exact commit. It performs a clean install and runs acceptance, verification and the offline browser check. The packaging command requires a matching preview tag, three browser reports, 37 checkpoints, two HTML digests and a verification result. The publish job checks the manifest, stages a draft, publishes a prerelease and checks the hosted digests. No stable publishing path is enabled.

```sh
gh workflow run release.yml --ref "$TAG" -f tag="$TAG" -f revision="$(git rev-parse HEAD)"
gh release download "$TAG" --pattern SHA256SUMS --pattern Ore-Hours.html --pattern Ore-Hours-Playtest.html --pattern RELEASE.md --pattern ore-hours-evidence.zip
shasum -a 256 -c SHA256SUMS
```

Download into an empty directory. Keep the two HTML files together and recheck them with `node tools/browser.js /absolute/path/to/Ore-Hours.html`. Unpack the evidence in an empty directory and set `EVIDENCE` to that path for `npm run verify` from the tagged checkout. The package contains only original art, original audio, synthetic play traces and automated captures.

[Release workflow](../.github/workflows/release.yml) · [Recovery tests](../test/save.test.js) · [Provenance](../tools/provenance.js)
