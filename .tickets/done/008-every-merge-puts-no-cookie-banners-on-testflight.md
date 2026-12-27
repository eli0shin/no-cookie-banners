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

## What the monthly job must call

`POST https://api.github.com/repos/eli0shin/no-cookie-banners/actions/workflows/ios.yml/dispatches`

- **Workflow:** `ios.yml` ("iPhone and iPad app").
- **Ref:** `main`. A run on any other ref fails, because only `main` can use the signing secrets.
- **Inputs:** none. The body is `{"ref": "main"}`. Hordex's ticket 025 says how to get the run's ID back.
- **Token:** a fine-grained token for `eli0shin/no-cookie-banners` with the repository permission **Actions: read and write**. The same token can read the run's result.
- **Result:** the run's conclusion. It is `success` only when Apple has processed the build and the internal testers have it. The jobs' limits are 10, 45 and 60 minutes, plus time queued. Runs on `main` wait for each other and none is cancelled to make way for a newer one.

Not run on `main` yet: that needs the merge, the upload key, the app record and the profiles.

## What the Linux build showed

Run 52065752808, on a throwaway branch since deleted, built the app with nothing cached in about 5 minutes, 98 seconds of it xtool, and signed it with a throwaway certificate. Compared with Xcode's build of the same commit:

- The extension has the same files, and the build fails if one differs from `dist/unpacked`.
- xtool compiles this app's asset catalog, so nothing is made on a Mac. It writes the icon in the older separate sizes, where Xcode keeps one 1024 px image. The sizes and the pictures checked are right.
- The `copypng` stand-in from MyGoLinks' ticket 042 is needed here too.

## Resolution

Merged PR #7 as 621b80c. All builds below were made, signed and uploaded on Linux, and reached the internal testers:

- The merge's run 52124528894 put up 0.1.29.
- Dependabot's autoconsent bump to 19.6.0 (PR #9) then merged itself and started run 52124828380, which put up 0.1.31 (`20261227.144443`), and the Chrome publish.
- A run started by hand on the same commit, 52125569551, put it up again as `20261227.144443.1`.

What the monthly job must call is above. It joins the job in proxmox-config ticket 222.
