# MISSION 15 · v1.3 visual review
Open review.html for the 27-entry gallery. Select **Preview both workout views** to enter the app with pending demonstrations enabled. Use the day selector to inspect exercise cards. Start a guided session to see the same media during exercise intervals. Monday begins with a two-minute warm-up. Sunday starts immediately with walking. In guided mode, videos start muted when permitted. Reduce Motion and autoplay restrictions leave manual controls available. The gallery and workout cards use manual playback. Exit preview to return to approved-only mode. Use a separate browser profile for testing because preview workouts use the same history as regular workouts.

For a local installation, run `python3 -m http.server 8000` in this folder and visit http://localhost:8000/review.html. Offline installation needs localhost or HTTPS. In the preview app, expand **Offline demonstrations**, save the library, wait for 27 files, then close and reopen the preview. A file opened directly from disk cannot install a service worker.

## Review queue
All 21 three-second videos and six stills are pending. No exercise is professionally cleared. The original synthetic instructor and movement style were accepted for continued development. No third-party media, real instructor footage or audio was used.

- Check every clip against the prescribed movement and ASSET_POLICY.md. Record a non-personal review ID and applicable rights review before approving individual entries in library.js.
- Several loops demonstrate one side. Review opposite limb coordination in dead bugs and bird dogs, shoulder contact in taps, step sequencing in burpees and heel contact in heel taps. Check rear-foot sliding in lunges, the walking loop seam, hand placement in push-ups and arm-circle depth in shoulder mobility. The overhead Y-T view does not establish lift height.
- Motion uses discrete generated positions. Many return phases reverse the first half. Variations in clothing, limb shape and framing remain possible. The loops do not set workout pace.
- Test installed iPhone Safari playback, interruption, seeking, limited storage, reduced motion, VoiceOver and offline reopening before rollout. Confirm fallback behavior after deleting saved clips.

## Sources
The catalog records the generator, date, reference, source filename, terms note, reviewer status and description. No commercial rights determination was made. Original grids are retained in the generation workspace. The 23 new studies use the fictional instructor from exec-2d58d556-4612-4f8f-a2b2-a1d621c60d64.png. The final dead-bug sequence uses the overhead study exec-de71d5a7-67f8-493c-a2d0-3df0aa7e3abd.png as an intermediate reference. The four pilot sources are described in prototypes/README.md.

To rebuild the additional studies with FFmpeg from the original grids, run from the root with SOURCE_DIR set to the folder containing the referenced sheets.

```sh
while read -r slug sheet columns rows cell; do
  sh prototypes/encode.sh "$SOURCE_DIR" "$sheet" "$slug" "$columns" "$rows" ${cell:+"$cell"} || exit 1
done < prototypes/sheets.txt
```

Use **Show AI exercise previews** to save a choice in this browser. The guided schematic also offers an opt-in button. Opening the review URL alone enables previews for that URL. Exit preview clears the saved choice. Safari and an installed app may have separate storage.
