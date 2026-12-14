# Entry Page Tools for Seanime

Adds four buttons to the row of buttons on an anime's page, and fixes how Seanime handles rewatches.

## The buttons

- **Watch / Continue** - one click starts the next episode. The label follows your list:
  `Watch · Ep 1`, `Continue · Ep 5`, `Rewatch` (Completed), `Continue rewatch · Ep 5` (Rewatching) or `Up to date` (the next episode is not out yet).
  It plays the file from your library if you have one, otherwise it starts a torrent stream (or a debrid stream) and **auto-picks the torrent** with the Auto-select profile you set in Seanime.
- **Pencil / +** - the AniList entry menu: status, score, progress, start and finish dates, total rewatches, custom lists, and a bin to remove the anime from your list.
- **Eye** - hides the episodes you already watched on the anime page (a Completed anime is never hidden, since you have not started a rewatch).
- **Sort** - shows the newest episode first.

## Preload the next episode

When you watch a torrent stream from here, the plugin starts preparing the next episode when you pass the halfway point. If Seanime's own "preload next stream" setting is already on, the plugin does nothing so the work is not done twice. Turn this on or off in the plugin tray.

## Rewatches

Seanime never updates the progress of an episode you have already seen, so it never started a rewatch and never counted one on AniList. This plugin does:

1. You finish **episode 1** of an anime that is **Completed** -> AniList status becomes **Repeating**, progress 1. (A single-episode anime or movie just gets +1 rewatch.)
2. The page shows **Rewatching** instead of "Repeating".
3. You finish the **last episode** -> Seanime marks it Completed as usual and the plugin adds **+1 to AniList's rewatch counter**.

[Check Watched Episodes](https://github.com/Naluks/check-watched-episodes) 1.5.0 or newer clears and re-checks the green marks for the rewatch. If you install both, each step still happens once.

## Permissions

`storage`, `anilist`, `database`, `anilist-token` (the AniList menu uses your token to save dates, rewatches and custom lists), `playback`, network access to your own Seanime server (to read the torrent streaming setting) and the `dom-script-manipulation` flag (needed for the buttons and the menu).

After installing or updating, grant the permissions and reload the page (Ctrl+R).

## Good to know

- Starting streams needs Torrent streaming or a debrid service set up in Seanime. With neither, you get a message instead.
- The hide / newest first options use the markup of Seanime's episode cards; a big Seanime redesign could need a selector update.

## Changelog

- 1.1.0: Watch/Continue now presses Seanime's own episode card, so your native auto-select and player settings apply. Rewatches start from the watch history (85% played), so Hide watched works on rewatches.
- 1.2.0: Watch/Continue presses the inner click area of Seanime's episode rows too. The Hide watched button is greyed out when there is nothing to hide (completed or not started). New button and tray option to hide the big episode cards.
- 1.3.0: Fixed the big-cards button for the torrent streaming tab. Hide watched now works for completed anime too, and shows "You watched every episode" (or "every available episode" with a countdown to the next one). New Skip opening/ending buttons for the native player: right side, glass style, with a Skip buttons tab in the player Preferences (size, position, visibility). This plugin's own preload is now off by default: it ran a second stream next to the native player and could delay the next episode and duplicate subtitles.
