# Entry Page Tools

> One-click watching, an AniList editor, smarter episode lists and big skip buttons, right on the anime page.

Entry Page Tools adds a row of buttons to every anime page and fixes how Seanime handles rewatches. It also gives the native player big, easy-to-see **Skip opening / Skip ending** buttons.

| | |
| --- | --- |
| **ID** | `entry-page-tools` |
| **Author** | Naluks |
| **Language** | Multi-language, written in JavaScript |
| **Manifest URL** | `https://raw.githubusercontent.com/Naluks/seanime-entry-page-tools/main/entry-page-tools.json` |
| **Website** | https://github.com/Naluks/seanime-entry-page-tools |

## Features

### On the anime page
- **Watch / Continue** - starts the next episode in one click. The label follows your list: `Watch · Ep 1`, `Continue · Ep 5`, `Rewatch` (Completed), `Continue rewatch · Ep 5` (Rewatching) or `Up to date` (the next episode is not out yet). It presses Seanime's own episode card, so your auto-select profile and player settings are used exactly as if you had clicked the episode yourself.
- **Pencil / +** - the AniList editor: status, score, progress, start and finish dates, total rewatches, custom lists and a bin to remove the anime from your list.
- **Hide watched (eye)** - hides the episodes you already watched. It also works on completed anime. When every available episode is hidden, a message tells you: *"You watched every episode"* for finished anime, or *"You watched every available episode. Episode N releases in 2d 3h 4m 5s"* with a live countdown for airing ones. Anime that are not released yet show *"No episodes have been released yet. Episode 1 in ..."* (or *"No date announced yet"*).
- **Hide big cards** - hides the large episode cards at the top and keeps only the list.
- **Newest first** - shows the newest episode first.

### Rewatches that finally count
Seanime ignores episodes you have already seen, so it never started or counted a rewatch. This plugin does:
1. Finish **episode 1** of a **Completed** anime: AniList becomes **Repeating** (progress 1). The page says **Rewatching**.
2. Finish the **last episode**: it is marked Completed as usual and AniList's **rewatch counter goes up by one**.

### Skip buttons for the native player
- **Chapter names are detected for you.** Seanime only skips a few chapter names by default, so the plugin adds *intro, opening, op, ending, ed, outro, credits, recap* to Seanime's own **Extra Chapters to Skip** list (you can edit or switch this off).
- Seanime's *Skip opening* and *Skip ending* buttons are restyled: a glass pill with an arrow icon, both on the **right side** of the screen, also visible in fullscreen.
- A new **Entry Page Tools** tab in the player's **Preferences** lets you choose the size, the position (bottom right, right middle, top right), the height from the bottom, the visibility (**always** or **only when the mouse moves**), the **skip hotkey** (Tab by default; S, Enter, ] or off) and the chapter names to skip. Changes apply instantly.
- **Always show** uses a button of the plugin's own: Seanime only draws its skip button while the player controls are visible, so the plugin draws one that stays on screen for the whole opening or ending (from the file's chapters or Seanime's skip times). The hotkey skips the opening or ending that is playing, in any visibility mode.

## Requirements

- **Seanime 3.x** with plugin support (developed and tested on 3.10).
- A **Torrent streaming** or **debrid** service set up in Seanime for the Watch / Continue button to stream (files in your library play directly).
- An **AniList account** logged in to Seanime for the editor and rewatch counting.
- *Enable watch history* turned on in Seanime's settings (recommended, it is used to detect finished episodes).

## Recommended companions

- [Check Watched Episodes](https://github.com/Naluks/check-watched-episodes) 1.5.0 or newer: it clears and re-checks the green marks when a rewatch starts. If you install both, every step still happens only once.
- [Recently Watched](https://github.com/Naluks/Recently-watched-seanime): the home row.

## Installation

1. In Seanime, open **Extensions**.
2. Click **Add extension** and paste this manifest URL:

   ```
   https://raw.githubusercontent.com/Naluks/seanime-entry-page-tools/main/entry-page-tools.json
   ```

3. Click **Find**, then **Install**.
4. Open the plugin's permission prompt and **grant every permission** it lists (see [Permissions](#permissions) for why each one is needed).
5. Reload the page (**Ctrl+R**) so the plugin starts.

**Updating:** Seanime may not update plugins that use the script permission by itself. If a new version is not picked up, remove the plugin and add it again with the same URL, then reload and grant the permissions again.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `storage` | Remembers your button settings. |
| `anilist` | Reads your list and the episode information. |
| `database`, `anilist-token` | The editor and the rewatch counter save dates, rewatches and custom lists to AniList with the token Seanime already holds. The token is never shown or stored by the plugin. |
| `playback` | Detects when an episode finishes, for rewatches. |
| Network access to `127.0.0.1` / `localhost` only | Reads your own Seanime server's torrent streaming setting. |
| `dom-script-manipulation` (unsafe flag) | Runs a small script inside Seanime's page. This is how the plugin adds buttons and handles clicks instantly. Seanime shows a warning for this flag and turns off auto-update for the plugin. |

## How to use it

1. Open any anime page. The buttons appear in the row under the title.
2. Click **Watch / Continue** to start the next episode.
3. Use the plugin tray (the plugin icon in Seanime's side bar) to switch options on or off: hide watched, newest first, hide big cards and the optional preload.
4. In the player, open **Preferences** and choose the new **Entry Page Tools** tab to tune the skip buttons.

## Good to know

- The *Hide watched*, *Hide big cards* and *Newest first* options rely on the markup of Seanime's episode cards. A large Seanime redesign may need an update.
- This plugin's own **preload of the next episode is off by default**. It could start a second stream next to the native player and delay the next episode or duplicate subtitles. Prefer Seanime's own *Preload next stream* setting.
- The skip buttons only appear when the video file has **chapters** with names that match the list. Videos without chapters have nothing to skip to.
- The plugin recovers by itself if the page reloads or a page request gets stuck.
- The "You watched every episode" message also shows on the streaming tabs.

## Changelog

- **1.5.1** - Fixed the Entry Page Tools tab in the player Preferences copying another plugin's tab (and its behaviour) when several plugins add tabs.
- **1.5.0** - Skip hotkey (Tab by default, changeable in the Entry Page Tools tab of the player Preferences). "Always show" now really stays on screen: the plugin draws its own skip button during the opening / ending instead of relying on Seanime's, which disappears with the player controls.
- **1.4.6** - The Continue / Watch button, the hidden episodes and the messages follow the episode counter when you edit it by hand.
- **1.4.5** - Fixed the releasing / not-yet-released detection: the anime status was compared in a way that never matched, so those anime were treated as already out and the messages never appeared. Also fixes "Up to date" on the Watch button.
- **1.4.4** - The message for anime that are not released yet now sits under the "Not yet released" heading, in the same style as the finished one, and says "No date announced yet" when there is no date.
- **1.4.3** - New message on anime that are not released yet ("No episodes have been released yet. Episode 1 in ..."). The releasing message reads "Episode N releases in ..." and now also shows when the anime list copy lacks airing info.
- **1.4.2** - Removed the expand-button fullscreen option. The Preferences tab is now called Entry Page Tools.
- **1.4.1** - The "watched every episode" message now sits right under the Auto-select row of the streaming tabs, where the episodes would be.
- **1.4.0** - Fixed the "watched every episode" message not showing (streaming tabs). Skip buttons: chapter names (intro, opening, ending, credits...) are added to Seanime's skip list, new option to go fullscreen from the expand button (removed in 1.4.2). The plugin now heals itself if it stops responding.
- **1.3.0** - Big-cards button fixed for the torrent streaming tab. Hide watched works on completed anime and shows the "watched every episode" message. New skip buttons and their Preferences tab. Own preload off by default.
- **1.2.0** - Watch/Continue works on the episode rows too. New hide-big-cards option.
- **1.1.0** - Watch/Continue presses Seanime's native episode card. Rewatches start from the watch history.
- **1.0.0** - First release.

## More plugins by Naluks

| Plugin | What it does |
| --- | --- |
| [Sequel Alert](https://github.com/Naluks/seanime-sequel-alert) | Never miss the sequel of an anime you finished |
| [Planning Watch](https://github.com/Naluks/seanime-planning-watch) | A page that reminds you what to start and what to resume |
| [Studio Follow](https://github.com/Naluks/seanime-studio-follow) | Follow studios and staff, browse everything they made |
| [For You](https://github.com/Naluks/seanime-for-you) | Personal recommendations from your highest rated anime |
| [Check Watched Episodes](https://github.com/Naluks/check-watched-episodes) | Green "Watched" marks on the episodes you finished |
| [Exclude Anime on List](https://github.com/Naluks/Remove-anime-already-on-list) | Hide anime you already have from Home carousels |
| [Recently Watched](https://github.com/Naluks/Recently-watched-seanime) | A "Recently watched" row on your Home screen |
| [Hover Redesign](https://github.com/Naluks/seanime-hover-redesign) | A cleaner hover card on every poster |

---
Made by [Naluks](https://github.com/Naluks). Found a bug or have an idea? [Open an issue](https://github.com/Naluks/seanime-entry-page-tools/issues).
