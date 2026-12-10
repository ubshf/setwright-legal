# Felix feedback: isolated test track

Baseline: production main 9fb29a21870c5241024e5e3d9cd0c53a75d72de4 (Social 6).
Branch: test/felix-feedback-20261210. No merge or production deployment authorized for this test track.

## First prepared change

Direct repetition entry accepts decimal values, including 7.5. The repetition wheel still advances in whole steps; weight wheel behavior is unchanged. Existing autosave stores the numeric value without rounding. The narrow change is present both in the delivered bundle and the corresponding source declaration; rebuilding the whole app from the archived source is not part of this test.

Verified locally with a seeded workout and the actual app UI: enter 7,5 using the keypad; localStorage session contains reps: 7.5. This browser test does not write production data.

## Next test scope proposed for review

1. Additional load per set: optional known extra kg OR count of unknown add-on weights. Example: 80 kg + 1 add-on. Keep exact typed kg values; do not add tiny increments to the wheel. Do not silently multiply a unit count into kg. Persist the mode and value in current sessions, saved history, restored last-set values and backup/export. For known kg, count the extra weight exactly once; unknown units require volume to say that their unknown load is excluded. Reuse existing exercise variants for different machines/gyms.
2. Partial and assisted repetitions: the initial test accepts 7.5 as requested in the conversation. A partial repetition and a full repetition completed with assistance are different; do not assume one assisted repetition equals 0.5. If assisted counts are needed beyond decimal notation, store them separately (example: 8 + 2 assisted) and avoid treating them as unassisted PRs/estimated 1RM. A compact superscript may summarize the extra information, but editing and accessibility must spell out its meaning.
3. Direct discard: a small secondary icon beside the existing finish action opens the existing discard confirmation directly. Keep the finish label and existing confirmation; a bare cross can also mean close/collapse. Do not discard on the first tap.
4. Verify warm-up and drop-set options rather than rebuild them: the deployed bundle has both handlers. Felix retracted the warm-up issue as a misclick. Check visible state, persistence, last-set restoration and calculation behavior. Drop segments should count their own weight times reps once; warm-up sets remain excluded from working-volume/PR calculations.
5. Calendar regression: finish a workout, reload, navigate to the correct day and test midnight/time-zone boundaries. This is a regression check, not a new feature.

## Notifications: separate next milestone

- Add an in-app notification list for received friendship requests and responses. A persistent read/unread state is required.
- Web push can notify outside the app only after permission and with server scheduling/network delivery. Installed iOS web apps have platform prerequisites; local browser timeouts cannot guarantee a suspended-app alarm.
- Do not promise custom selectable iOS web-push sounds, reliable background 3-2-1 beeps, silent-mode bypass or a live lock-screen countdown. Native Android local notifications are a separate route; iOS Live Activities require native implementation.
- Foreground countdown remains three beeps at 3/2/1 and the selected completion sound once. No replay of missed beeps on returning to the app.
- This test branch must not schedule production push notifications or alter production database schemas.

## Later backlog, not part of the first test

Training groups/My Gym and group tags; group chat; earned points and cosmetic profile upgrades/shop. Avoid competitive group rankings until scoring and abuse handling are designed. Existing public messages, friends-only workouts, attachments and reactions already cover much of the original social proposal.

Camera: the reported difference is specific to the front-camera iOS confirmation UI. Do not apply a blanket flip to all image uploads. A custom in-app capture route would be a separate UX decision.

## Release gates

Use an isolated origin and local fixtures for the first test. If real cloud sync is tested, use a dedicated test account; do not overwrite the owner's production backup. Preserve sounds, login, completed workouts and the existing design. Run targeted data/persistence and UI checks for each implemented change. Supply a private preview only when the agreed scope is implemented; no production deployment before explicit go.
