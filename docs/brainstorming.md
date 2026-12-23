# Brainstorming - OSRS Arcs

## Summary

OSRS Arcs is a web app (with eventual possible extension into an Runelite plugin or mobile app) that is aimed at providing a rich visualization of progression of account(s) in OldSchool Runescape. It will primarily (or initially) be a React web app that provides a rich visualization of nodes/edges (like a flowchart) to show progression. Each node will represent a skill level, quest, item, or anything customizable by the user. Users can then build their own "arcs" (series of nodes/edges representing goals/progression).

## Problem this solves

There are many different ways that players of OSRS currently talk about, show, or share progression. There are many guides that simply are a list of TODO's (e.g. "get Rogues outfit, then get 92 Thieving, then get 10m at least or 99 from Ardougne knights"). There are also Wiki guides that show "early", "mid", and "late game" gear for a given boss. Finally, there are some flow charts that show a progression of an account (e.g. "melee gear progression" guides on YouTube, or Ladlor's Chart - which is just a visual representation of his ironman text guide).

The one thing all of these have in common is that there are various stages of progression with 'milestones' to walk through. They are all helpful to guide users from "where they are now" (usually assuming new account/basic items) to "where they want to be" (usually late game gear, BIS for a specific goal, etc.). Arcs - at it's core - is meant to be an app that is a the medium for sharing these progressions as efficiently and universally as possible. This can be ideal for something as simple as "from beginner to BIS gear at this raid" to "beginner HCIM to Grandmaster Achievements" guides.

## Proposed Solution

The core problem Arcs attempts to solve is providing an easy and convenient way to share progression steps. There are two answers to this problems: rich visual UX, and copy/paste-able data/API.

The rich visual UX should be a feature rich React app. This should have the ability to shown on screen or screenshot and paste on Discord (or anywhere else) and be easily understandable for what the progress is. Additionally, this should offer an intuitive and a rich experience for building the progress in the first place. It should ease some trouble spots from guide/progress-building (e.g. forgetting about requirements) by highlighting possible issues with progression and auto-suggesting pre-nodes and post-nodes. Finally, it could also show possible side-grades, important information, and custom notes. A lot more could be said about this - fundamentally the goal is an easily usable and beautiful UI/UX that makes guide-building easier and nicer to build and show off.

The copy/paste feature for the app should make this easy to share with others who want to input custom arcs into their own progression. This may be best as JSON (like a normal API expectation), or possibly could be CSV or another format. This should work similarly to tile markers: one could easily and quickly share their progression, and another could easily and quickly save that into their own arc library.

## Possible Future

This primarily is a web app mostly because one of the core suggested solutions is the rich UX that providers users with a pleasant building and visualizing experience. However, this could likely extend to either mobile apps or a Runelite plugin. This would allow users to visualize their arcs in a Runelite sidebar or on their phone. This should have a similar beautiful experience - though it could be much trickier to give the same rich experience as in the web app.

## Domain Glossary

- Arc: Series of nodes/edges that are standalone.
- Node: Granular point-of-accomplishment.
- Edge: Types of connections between nodes (e.g. "requirement", "side-grade", etc.)
- Era: Collections of nodes that are grouped together into larger stages (subset of an arc).

## Architectural Brainstorming

### Local First

The app will have pre-seeded defaults that anyone can see when visiting the site. They can make changes (new arcs, new nodes, complete nodes, etc.) and this will be persisted via localStorage.

Users can log into (subscriber?) accounts and have the change persisted. This additionally would then allow changes in other places (mobile app? RL plug-in?) and have it all synced. Even if changes couldn't be made elsewhere, it would allow 'importing' those changes into those other places without manual redoing steps.
