# Push-ups, visual pilot 01
Open /prototypes/ on a local server. This page is intentionally isolated from the workout, history and service worker shell. Do not register this clip as approved.

- Generator — OpenAI ImageGen, 2026-12-13. Generation reference and source file — exec-1f88b6f3-9393-4cde-aaeb-27bb3d88dca3.png in the workspace generated_images folder.
- Original fictional adult in a muted green shirt, side view, six descending poses on a 2 × 3 sheet. No external footage. Run `sh prototypes/build.sh path/to/sheet.png` from the repository root with FFmpeg.
- Review pending. No reviewer assigned. Motion is stepped. Check wrist placement, elbow path and hip alignment at the bottom before further production.
- Terms — OpenAI output terms applicable to the generating account. Confirm applicable terms before commercial use. No exclusivity claim.

## Additional visual studies
The owner approved the instructor and studio style only. All three studies were generated on 2026-12-13 with OpenAI ImageGen from the original push-up reference. Same terms as above. No reviewer assigned. All await professional review.

| Study | Generation reference and original source | Review notes |
| --- | --- | --- |
| Reverse lunges | exec-0eb8aad9-b6a1-42d3-ae32-5c252dedba8a.png | One side only. Check stride and rear foot drift. |
| Bodyweight squats | exec-437d400c-fd3d-4136-86d6-618e5d69fad7.png | Check depth and stance from a second angle. |
| Forearm plank | exec-2d58d556-4612-4f8f-a2b2-a1d621c60d64.png | Original still. Check neck and hip alignment. |

Run `sh prototypes/standing.sh LUNGE_SHEET SQUAT_SHEET` from the repo root. The three-second loops use discrete poses and reverse the descent for the return.

## Motion revision 2
These clips supersede the six-pose studies above. OpenAI ImageGen, 2026-12-13, same terms and reference instructor as pilot 01. Each source was generated from its corresponding six-pose sheet. Review pending, no reviewer assigned. Run `sh motion.sh /path/to/generated_images` from this directory. Earlier scripts reproduce revision 1 only and overwrite the current clips.

| Exercise | Original sheet and generation reference | Poses |
| --- | --- | --- |
| Push-ups | exec-b9d9eb68-2c01-4950-89a7-e241cb9e8044.png | 15 |
| Reverse lunges | exec-e1940d7c-aeaf-4fb5-ad44-3eb15a64c685.png | 16 |
| Bodyweight squats | exec-cf91ae85-80bd-441b-9656-ee930c1110de.png | 16 |

The new sequences use separate generated poses, not motion capture. Return phases replay in reverse. Fine detail is lower per pose. Check hand placement and depth on push-ups and rear foot sliding during lunges before considering integration. The plank is unchanged.
