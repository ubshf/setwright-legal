# Felix feedback: isolated test track

Baseline: production main 9fb29a21870c5241024e5e3d9cd0c53a75d72de4 (Social 6).
Branch: test/felix-feedback-20261210. No merge or production deployment authorized for this test track.

## Implemented in test build 5

Direct repetition entry accepts decimal values, including 7.5. The first keypad press appends to the displayed wheel value instead of clearing it; a comma can follow the existing value. The repetition wheel still advances in whole steps; weight wheel behavior is unchanged. Existing autosave stores the numeric value without rounding. The change is present both in the delivered bundle and the corresponding source declaration; rebuilding the whole app from the archived source is not part of this test.

Extra load per set is available from the existing set-options sheet. A known decimal load is stored as `extraKg`; an unknown plate count is stored as `extraPlates`, without guessing its mass. The current row and completed history retain these fields. The Social workout summary shows partial volume if unknown plates are present; the workout detail shows the extra load. Stats add known extra kg exactly once and omit warm-up sets, while drop sets count as performed working sets. Warm-up, drop-set and equipment state persist into saved rows. Equipment is chosen through the exercise info sheet from presets or entered as a custom name/grip. The exercise name reflects it in the current training and history; the statistics list treats the named variant separately.

A small red cancel control appears beside Finish only after Start. It opens the existing discard confirmation. Finish saves immediately when at least one set is complete; without a completed set, the existing confirmation still explains the empty entry. The normal workout layout and Dock are otherwise untouched.

Verified locally with the actual app UI and seeded local-only data: entering `,5` after the displayed `10` stores 10.5; 80 kg plus 0.25 kg is saved; a warm-up and a drop set retain their marks; unknown plates remain a count; equipment appears in saved exercise names. These values also survive in the next session's remembered rows. The statistics example (80.25×10.5 + 70×7) displays 1,332.63 kg and excludes an 80×10 warm-up. It flags the unknown add-on load. After reload, the saved workout still marks the correct calendar day. Cancellation leaves the active workout intact; confirming discard removes it. No browser check writes production data.

## Remaining checks and later extensions

1. Assisted repetitions remain a separate future feature (`8 + 2 unterstützt`). A partial repetition and a full repetition completed with assistance are different; do not assume one assisted repetition equals 0.5 or treat it as an unassisted PR.
2. Calendar placement after reload passed for a same-day local fixture. Test midnight and time-zone boundaries separately with a dedicated test account or local fixture. No calendar behavior was changed in this build.
3. Check equipment wording with real workout names. This test prefixes a chosen preset or custom grip; it removes an existing leading equipment word before adding the new one. A larger curated exercise-to-equipment naming catalog is future work.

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
