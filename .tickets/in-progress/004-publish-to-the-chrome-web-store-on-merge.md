---
Assigned-To: no-cookie-banners@004-publish-to-the-chrome-web-store-on-merge
Tags: []
Parent: 001-cookie-banners-never-show-up
Blocked-By: []
---
# Publish to the Chrome Web Store on merge

Implements map 001, D4. Read the parent, including Rules every worker follows.

When a PR merges to `main`, CI publishes the extension to the Chrome Web Store through Eli's Chrome developer account, modelled on my-go-links' `~/code/my-go-links/.github/workflows/publish-browser-extensions.yml` (Workload Identity Federation to the Chrome Web Store API). Each merge needs a new manifest version, so the workflow handles versioning without Eli bumping it by hand.

Set up whatever this needs and Eli authorized: the store item in his developer dashboard (using his logged-in Chrome), its listing and privacy fields, Google Cloud access for this repo, and repo variables. Store visibility (public or unlisted) is not yet decided (map, Not yet specified): ask the orchestrator before the first submission.

Done when a merge to `main` runs the workflow and the store accepts the submission.

Also implements map 001, D6: set up an automated PR that bumps the bundled rules library (for example Dependabot), so merging it publishes fresh rules.

Also implements map 001, D8: the bot's rules-library bump PRs merge themselves once CI passes.
