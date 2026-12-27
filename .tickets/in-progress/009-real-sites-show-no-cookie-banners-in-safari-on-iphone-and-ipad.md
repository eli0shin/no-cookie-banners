---
Assigned-To: no-cookie-banners@009-real-sites-show-no-cookie-banners-in-safari-on-iphone-and-ipad
Tags: []
Parent: 006-no-cookie-banners-in-safari-on-iphone-and-ipad
Blocked-By: []
---
# Real sites show no cookie banners in Safari on iPhone and iPad

Implements map 006, D1. Read the parent, including Rules every worker follows.

Phones often get a different page, and a different banner, than a desktop does. Check the merged app in Safari on an iPhone Duo and an iPad mini simulator against the sites in `docs/live-check.md`, plus other popular sites that show a consent banner on a phone. Fix what the extension misses, as ticket 005 did for Chrome, with a test for each fix.

Done when every banner that showed is gone on both, the fixes are merged, and `docs/live-check.md` has the Safari results. List sites that couldn't be checked, and why.

## Resolution so far

Merged PR #8. Of 90 real sites checked in Safari on iPhone Duo and iPad mini simulators, 42 showed a banner and 41 are gone on both; results are in `docs/live-check.md`. Open: nu.nl, whose consent page seems to accept only a real tap. Asked Eli (q2) whether it stays a known exception.
