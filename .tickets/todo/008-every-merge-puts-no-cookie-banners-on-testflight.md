---
Assigned-To:
Tags: []
Parent: 006-no-cookie-banners-in-safari-on-iphone-and-ipad
Blocked-By:
  - 007-no-cookie-banners-runs-in-safari-on-iphone-and-ipad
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
