# Ship one offline HTML file

## Context

External asset requests and module imports can fail on a local file URL. A release that works only from its source tree is hard to play offline.

## Decision

Bundle the modules and embed both images and audio clips. Open the final file in a Chromium context with networking disabled. Stage a tagged preview and verify hosted asset digests.

## Consequences

Players need no runtime install. Embedded media increases the file size. Browser storage can be path-specific, so exported saves support transfers.

[Implementation](../../tools/build.js) · [Related code](../../.github/workflows/release.yml)
