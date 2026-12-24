# Visual asset policy
Use original AI-generated fictional instructors, not based on identifiable people. No third-party stock photos, videos, copied footage, brand logos or proprietary imagery. Do not claim AI output guarantees exclusive rights or non-infringement. Record generator, date, prompt or generation reference, source file, applicable terms, review status and reviewer for each asset. Keep provenance in repo without personal information. Check terms before commercial use.
## Style
Realistic adult instructor, neutral unbranded athletic clothing, consistent lighting and camera angle, minimalist setting. Complete controlled movement loop; no unnecessary motion for static holds. Prefer 3–6 seconds where appropriate; use start/end stills and accessible text. No audio required.
## Acceptance
Check anatomical consistency, correct exercise identity, joint positioning, full movement, smooth transitions, no unintended jumping, no logos, no recognizable real person. Qualified fitness review before commercial publication. Reject or regenerate inaccurate sequences. Never present unreviewed assets as validated. Host approved media locally and test offline. Prototypes currently not in repo; no third-party references may be substituted.
## Routine illustrations
`routines.png` is original decorative artwork generated with OpenAI ImageGen on 2026-12-21 (workspace date). Source generation `exec-0c34e1ed-a9ab-4107-a522-9145c35045f2.png` shows a fictional adult athlete in eight landscapes. Codex checked the mobile crops. The web and mobile builds display routines.webp, a WebP encoding of the same artwork. The source PNG stays available for older builds. No fitness professional has reviewed the poses. Use for navigation only. Check applicable OpenAI terms before commercial release.

## Illustrated movement studies
Original fictional character and scenery drawn procedurally by Codex on 2026-12-21 using Pillow and FFmpeg. Source and motion parameters are in `illustrated/render.py` for push-ups.mp4, squats.mp4 and jumping-jacks.mp4. The composite preview.gif uses these three clips synchronized to four seconds for comparison. No third-party media inputs. Review applicable OpenAI terms and codec licensing before commercial distribution. Codex visually checked sample frames. Professional technique review pending for all three studies.

The second illustrated pass uses shared body segment lengths and camera scaling per exercise. The first pass is preserved in commit bbb67cc. The comparison GIF places those original previews on the left and the revised loops on the right. Neither version has professional sign-off.

## Full illustrated library

The 25 additional MP4s in illustrated/ were drawn procedurally by Codex on 2026-12-21 with Pillow and FFmpeg. For each file the generation reference is its filename stem in movements.py, which uses the shared fictional instructor from render.py. The studies mapping in library.js pairs each workout exercise with its source MP4. The labeled set1, set2 and set3 GIFs derive from these loops and the approved visual prototypes in library order. No external imagery or footage. Review applicable OpenAI terms and codec licensing before distribution.

Codex checked rendered samples for framing and exercise identity. All movements remain unverified by a fitness professional. Check joint paths, range, contact points, opposite-side motion and breathing before release. Side-on views can obscure the far limbs.

The revised shoulder-taps.mp4 uses movements.py taps() for a three-quarter view with the right hand first. The first contact sheet was refreshed. In the player, the four timed side exercises use a horizontal reflection for the opposite view. Side labels and movement paths still require professional verification.

The 27 WebP sheets are rendered losslessly from the original MISSION 15 pose functions. Run python illustrated/backups.py with Pillow to regenerate the 40 frames per cycle. They retain the source review status.

The instructor uses the same base skin color for the face, neck, arms, hands and legs regardless of limb depth. Both sides use matching wristbands and shorts. The skin has no painted highlights. The original renderer produced all 28 revised clips and 27 workout sheets. Historical GIF comparisons are excluded from the app builds.
