
const workout = (id, name, day, detail, entries) => ({
  id, name, day, detail, duration: '90–105 Min.', source: true,
  exercises: entries.map(([group, name, sets, reps, rest, note = '', optional = false], i) =>
    ({ id: id + '-' + i, group, name, sets, reps, rest, note, optional })),
});

export const starterPlans = [
  workout('lower', 'Unterkörper', 'Dienstag', 'Lower Strength + Physique', [
    ['Vorbereitung', 'Beinbeuger', 2, '10–15', '60–90 Sek.', 'Vor den zwei Arbeitssätzen einen leichten Aufwärmsatz machen.'],
    ['Hauptübungen', 'Squat', 3, '4–6', '2–3 Min.'],
    ['Hauptübungen', 'Romanian Deadlift (RDL)', 3, '6–10', '2 Min.', 'Hüfte sauber führen und die Spannung halten.'],
    ['Hypertrophie', 'Hack Squat / Pendulum Squat / Beinpresse', 2, '8–12', '90–120 Sek.'],
    ['Hypertrophie', 'Beinstrecker', 3, '10–15', '60–90 Sek.'],
    ['Superset 1 · Adduktoren & Waden', 'Adduktorenmaschine', 3, '12–20', '60–75 Sek. nach beiden Übungen'],
    ['Superset 1 · Adduktoren & Waden', 'Wadenheben stehend oder sitzend', 3, '12–20', '60–75 Sek. nach beiden Übungen'],
    ['Superset 2 · Core', 'Hanging Leg Raises / Captain-Chair Leg Raises', 2, '8–15', '60–75 Sek. nach beiden Übungen', '2–3 Sätze.'],
    ['Superset 2 · Core', 'Cable Crunches', 2, '10–15', '60–75 Sek. nach beiden Übungen', '2–3 Sätze.'],
  ]),
  workout('upper', 'Oberkörper', 'Donnerstag', 'Upper Strength + Mass', [
    ['Hauptübungen', 'Incline Bench Press', 3, '5–8', '2–3 Min.', 'Ein vierter Satz ist optional bei guter Technik, Zeit und Energie.'],
    ['Hauptübungen', 'T-Bar Row / Brustgestütztes Rudern', 3, '6–8', '2–3 Min.', 'Ein vierter Satz ist optional bei guter Technik, Zeit und Energie.'],
    ['Hypertrophie', 'Dips', 3, '6–10', '90–120 Sek.'],
    ['Hypertrophie', 'High Row (Lat-Fokus) / Pull-Ups', 3, '8–12', '90–120 Sek.'],
    ['Superset 1 · Schultern', 'Seitheben am Kabel', 3, '12–20', '60–75 Sek. nach beiden Übungen'],
    ['Superset 1 · Schultern', 'Einarmige Rear Delt Flys am Kabel', 3, '12–20', '60–75 Sek. nach beiden Übungen'],
    ['Superset 2 · Arme', 'Overhead Cable Extension', 3, '10–15', '60–75 Sek. nach beiden Übungen'],
    ['Superset 2 · Arme', 'Hammer Curls / Cross-Body Hammer Curls', 3, '10–15', '60–75 Sek. nach beiden Übungen'],
    ['Finisher', 'Cable Crunches', 2, '10–15', '', 'Erste Priorität, falls der Bauchblock am Dienstag ausgefallen ist.', true],
    ['Finisher', 'Einarmige Cable Pushdowns', 2, '12–15', '', 'Zweite Priorität bei Zeit und Lust auf zusätzlichen Trizeps-Pump.', true],
  ]),
  workout('full', 'Ganzkörper', 'Sonntag', 'Full Body Mass + Athletic Touch', [
    ['Vorbereitung', 'Box Jumps / Broad Jumps', 2, '3–5', '60–90 Sek.'],
    ['Hauptübungen', 'Hack Squat / Pendulum Squat / Beinpresse', 3, '6–10', '2–3 Min.'],
    ['Hauptübungen', 'Bankdrücken / Chest Press', 2, '3–5', '2–3 Min.'],
    ['Hauptübungen', 'Deadlift', 2, '3–5', '2–3 Min.'],
    ['Hypertrophie', 'Pull-Ups / High Row / Lat Pulldown', 3, '6–10', '90–120 Sek.', 'Für die Maschinenvarianten 8–12 Wiederholungen.'],
    ['Hypertrophie', 'Butterfly / Pec Deck', 2, '12–20', '60–90 Sek.', 'Pflicht nach zwei schweren Sätzen Bankdrücken. Bei Bedarf kürzen.'],
    ['Superset 1 · Schultern', 'Seitheben am Kabel', 3, '15–20', '60–75 Sek. nach beiden Übungen'],
    ['Superset 1 · Schultern', 'Einarmige Rear Delt Flys am Kabel', 2, '15–20', '60–75 Sek. nach beiden Übungen', '2–3 Sätze.'],
    ['Superset 2 · Arme', 'Incline Dumbbell Curls / Cable Curls', 2, '10–15', '60–75 Sek. nach beiden Übungen', '2–3 Sätze.'],
    ['Superset 2 · Arme', 'Rope Pushdowns / Einarmige Cable Pushdowns', 2, '10–15', '60–75 Sek. nach beiden Übungen', '2–3 Sätze. Bei Zeitmangel zuerst kürzen.'],
    ['Finisher', 'Russian Twists / Woodchoppers / Landmine Rotation', 2, '10–15 pro Seite', '60 Sek.', 'Rotation oder Wadenheben wählen.', true],
    ['Finisher', 'Wadenheben', 2, '12–20', '60 Sek.', 'Wadenheben oder Rotation wählen.', true],
  ]),
];

export function newExercise() {
  return { id: crypto.randomUUID(), name: '', group: 'Übungen', sets: 3, reps: '8–12', rest: '', note: '', optional: false };
}
