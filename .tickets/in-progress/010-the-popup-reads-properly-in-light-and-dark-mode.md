---
Assigned-To:
Tags:
  - wayfinder-map
Parent:
Blocked-By: []
---

## Destination

The No Cookie Banners popup, its title included, reads properly in light and dark mode in Safari on the iPhone Duo (closed and open) and the iPad mini, and in Chrome. The fix has reached TestFlight and the Chrome Web Store.

## Eli's words

- Chief of Staff chat, 2026-12-27, assignment a62: "i did test the duo ooened up. ohhh is that why it looks like shit???? yeah fix the fucking extension title. i think thats an issue on chrome too."

## Rules every worker follows

- No load or stress tests on Eli's Mac.
- Only one iPhone or iPad simulator runs at a time on Eli's Mac, counting every agent's. Before booting one, check with `xcrun simctl list devices booted` that no other is running. Use one, shut it down, then boot the next. Leave other agents' simulators alone. Eli, in the Horde orchestration session, 2026-12-27: "there is never a reason to be running multiple motherfucking simulators on my fucking macbook".
- Don't install a build on Eli's iPhone or iPad. They get builds from TestFlight. Test in simulators you make for this work, and delete them when you're done.
- Ask through the orchestrator before anything on Apple's websites or API that creates, changes or removes something in Eli's account, and before using his signing files.
- Write to anyone as Eli only with his specific authority for that message.
- Never remove the superagent extension from Eli's Chrome.

## Decisions so far

### D1. Fix the popup in both browsers

Eli, quoted above: the title gets fixed, in Safari and in Chrome. Map 006 had left it because the fix also changes Chrome's popup.

### D2. The width stays as it is

Eli, Chief of Staff chat, 2026-12-27: "the width is not a problem on the duo. the text is". The popup keeps its 320px width; the text is what gets fixed.

### D3. The unreadable title is real, with the Duo closed

Eli asked "or maybe there is no issue?" about two screenshots of the popup on his open Duo in dark mode, then, about one with it closed: "oh there's supposed to be a fucking title there???" (Chief of Staff chat, 2026-12-27).

- Closed, in dark mode, Safari shows the popup as a white sheet, and the space beside the blue checkmark, where Safari's title belongs, is blank white. D1 stands, with no need to reproduce it first or ask him.
- Open, Safari shows a small popover with no title of its own, and the popup's dark text on white is readable.

Screenshots, in `/Users/elioshinsky/.local/state/herdr-core/default/files/t2y5/`: `IMG_0118.png` and `IMG_0119.png` open, `IMG_0121.png` closed.

### D4. No iPad mini check and no more simulator runs

Eli, in ticket 011's worker session, 2026-12-27: "what the fuck do you need an ipad mini for", "its a fucking title color and youre 30 minutes in", and later "you are done here. open the fucking pr and stop fucking wasting my time".

Eli, to the orchestrator, 2026-12-27: "there is no fucking reason to test on an iPad mini", and that the worker did useless work "instead of fixing a simple ass css issue".

So 011 merges without the iPad mini, without the fixed popup on the open Duo, and without before and after screenshots of every screen. This replaces what 011's "Done when" asks for. The fixed title was seen on the closed Duo simulator, in dark and light mode.

## Not yet specified

## Out of scope

- Which banners the extension handles, and how.

## Progress

- 011 merged as 2c8875c. 0.1.40 (`20261227.155413`) is on TestFlight for Eli. The Chrome Web Store has 0.1.40, pending Google's review; 0.1.31 was still the live version on 2026-12-27. The map closes once 0.1.40 is live there.
