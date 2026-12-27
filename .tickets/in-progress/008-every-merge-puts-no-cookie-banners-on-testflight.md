---
Assigned-To: no-cookie-banners@008-every-merge-puts-no-cookie-banners-on-testflight
Tags: []
Parent: 006-no-cookie-banners-in-safari-on-iphone-and-ipad
Blocked-By: []
---
# Every merge puts No Cookie Banners on TestFlight

Implements map 006, D2 and D3. Read the parent, including Rules every worker follows.

- A merge to `main` that changes what goes into the app puts a signed build on TestFlight, with no Mac involved.
- Dependabot's autoconsent bump does too, once it merges itself (`.github/workflows/merge-rules-bump.yml`).
- A workflow that can be started through GitHub's API, with no input, puts the current `main` up again with a new build number, however long ago the last change was.
- The run fails when Apple rejects the build or no build arrives.
- PR CI shows that the app still builds.

Hordex does this already, from a public repo like this one: `~/code/hordex/.github/workflows/ios.yml` and `ios-testflight.yml`, `ios/scripts/`, `ios/docs/releasing.md`, and tickets 006, 008 and 013 in `~/.local/state/tickets/hordex/done/`. Read them only; that repo has its own workers.

Facts that matter here:

- This repo is public, and the build needs files from the private `eli0shin/xcode-sdk`. None of them may reach an artifact, cache or log, and pull requests from strangers get neither the deploy key nor the signing secrets.
- GitHub gives Dependabot's pull requests no Actions secrets, and the bump merges only when the `CI` workflow succeeds on its pull request.
- A merge made with the workflow's token starts no push run, which is why `merge-rules-bump.yml` starts the Chrome publish itself.

Done when a merge to `main` has put a build on TestFlight that App Store Connect calls valid, a started-by-hand run has put up the same commit again, and the README covers it. Write in this ticket exactly what the monthly job must call: the workflow, the ref, any inputs, and the permissions its token needs.

MyGoLinks is trying a Safari web extension on Linux at the same time: ticket 042 in `~/.local/state/tickets/my-go-links` will say what it took. The monthly job is ticket 220 in `~/.local/state/tickets/proxmox-config`; it needs what this ticket writes down.

From the MyGoLinks orchestrator (2026-12-27): their Safari extension app builds on GitHub's Linux runners in about 3.5 minutes, and that build, signed on Eli's Mac, passed Apple's validation. Not proven yet: signing and uploading from Linux, and running it on a device. What it took beyond Hordex's setup is in their ticket 042, "What a Safari web extension app needs to build on Linux": a shared scheme named in `xtool.yml`, a stand-in for `copypng`, storyboards and the icon compiled on a Mac, `ITSAppUsesNonExemptEncryption` in `Info.plist`, and an App Store profile each for the app and the extension. The scripts are on branch `042-mygolinks-reaches-testflight-from-github-actions` of `eli0shin/my-go-links`, not reviewed yet.

The Apple and GitHub setup is the orchestrator's (map 006, D5). Already in place: the `signed-release` environment, which only `main` can use, with `APPLE_DISTRIBUTION_CERTIFICATE_BASE64`, `APPLE_DISTRIBUTION_CERTIFICATE_PASSWORD` and `APPLE_TEAM_ID`; and the repository secret `XCODE_SDK_DEPLOY_KEY`. Still to come: the upload key, the app record and the profiles.
