const pairs = [
  ['Dashboard','Dashboard'],['Statistik','Statistics'],['Einstellungen','Settings'],['Kalender','Calendar'],['Training','Workout'],
  ['Dein Training','Your training'],['Trainingspläne','Training plans'],['Training hinzufügen','Add workout'],['Widget hinzufügen','Add widget'],['Trainingspläne importieren','Import workout plans'],['Hinzufügen','Add'],['Profil','Profile'],['Hauptnavigation','Main navigation'],
  ['Darstellung','Appearance'],['Allgemein','General'],['Farbschema','Color theme'],['Dunkel','Dark'],['Hell','Light'],['Hintergrund','Background'],['Leuchten','Glow'],['Punktnebel','Dot fade'],['Sprache','Language'],['Deutsch','German'],['English','English'],['Globale Satzpause','Default rest time'],['Gewichtseinheit','Weight unit'],['Kilogramm (kg)','Kilograms (kg)'],['Pfund (lb)','Pounds (lb)'],['Archivierte Trainingspläne','Archived plans'],['Import und Export','Import and export'],['Trainingsdaten zurücksetzen','Reset workout data'],['Animation','Animation'],['Emojis beim Abhaken','Emojis when completing sets'],['Emoji-Vorlagen','Emoji templates'],['Aktuelle Emojis speichern','Save current emojis'],['Vorschau','Preview'],['Emoji hinzufügen','Add emoji'],['Emoji entfernen','Remove emoji'],['Vorlage speichern','Save template'],['Vorlage löschen','Delete template'],['Standardvorlagen wiederherstellen','Restore default templates'],['Tippe auf eine Vorlage, um ihre Emojis beim Abhaken zu verwenden.','Choose a template to use its emojis when completing sets.'],
  ['Übung','Exercise'],['Übung auswählen','Choose an exercise'],['Übung suchen','Search exercises'],['Messwert','Measure'],['Wiederholungen','Repetitions'],['Wiederholungen je Satz','Repetitions per set'],['Zeitraum','Period'],['Gesamt','All time'],['30 Tage','30 days'],['90 Tage','90 days'],['Max. Gewicht','Max weight'],['Volumen','Volume'],['Geschätztes 1RM','Estimated 1RM'],['Bestwert','Best'],['Seit erstem Eintrag','Since first entry'],['Zum vorigen Training','Since previous workout'],['Einträge','entries'],['Letzter Wert','Latest value'],['Nur Arbeitssätze','Working sets only'],['Für diese Auswahl sind noch keine passenden Sätze gespeichert.','No matching sets have been recorded for this selection yet.'],['Epley-Schätzung aus Gewicht und Wiederholungen.','Epley estimate based on weight and repetitions.'],['Wdh.','reps'],['Sätze','sets'],['Satzpause','Rest'],['Pause','Rest'],['Training gespeichert','Workout logged'],['Training geplant','Workout planned'],['Kein Training','No workout'],['Vorheriger Monat','Previous month'],['Nächster Monat','Next month'],['Kalender-Widget','Calendar widget'],
  ['Start','Start'],['Fertig','Done'],['Abbrechen','Cancel'],['Zurück','Back'],['Schließen','Close'],['Speichern','Save'],['Bearbeiten','Edit'],['Training bearbeiten','Edit workout'],['Training einklappen','Collapse workout'],['Training schließen','Close workout'],['Plan bearbeiten','Edit plan'],['Trainingstag löschen','Delete workout day'],['Einheit verwerfen','Discard workout'],['Einheit eintragen','Save workout'],['Training abschließen','Finish workout'],['Einheit','Workout'],['Nächster Satz','Next set'],['Nächstes','Next'],['Übungen hinzufügen','Add exercises'],['Supersatz','Superset'],['Supersatz verbinden','Link as superset'],['Supersatz lösen','Unlink superset'],['Pflichtübungen','required exercises'],['Optional','Optional'],['Satzoptionen','Set options'],['Satz entfernen','Remove set'],['Gewicht bearbeiten','Edit weight'],['Wiederholungen bearbeiten','Edit repetitions'],['Als Arbeitssatz markieren','Mark as working set'],['Als Aufwärmsatz markieren','Mark as warm-up set'],['Gewicht','Weight'],['Aufwärmen','Warm-up'],['Fortschritt ansehen','View progress'],['Übungsinfo','Exercise info'],['Zur Trainingsübersicht','Back to workout overview'],['Pause fortsetzen','Resume rest'],['Satzpause pausieren','Pause rest'],['Überspringen','Skip'],['Erholung','Recovery'],['Erholt','Recovered'],['Startklar','Ready'],['Wochen in Folge','weeks in a row'],
  ['Trainingsziel','Workout goal'],['Deine Trainingswoche','Your training week'],['Deine Ausstattung','Your equipment'],['Dein Trainingsalltag','Your training routine'],['Split wählen','Choose a split'],['Dein Wochenplan','Your weekly plan'],['Wie oft möchtest du trainieren?','How often do you want to train?'],['Wähle deine Wochentage.','Choose your training days.'],['Wochentag','Weekday'],['Flexibel','Flexible'],['Weiter','Continue'],['Zurück','Back'],['Kraft und Muskelaufbau','Strength and muscle gain'],['Allgemeine Fitness','General fitness'],['Beweglichkeit','Mobility'],['Voll ausgestattetes Studio','Fully equipped gym'],['Erfahren','Experienced'],['Anfänger','Beginner'],['Fortgeschritten','Advanced'],['Wie viel Zeit hast du pro Training?','How much time do you have per workout?'],['Trainingsplan erstellen','Create a workout plan'],['Oberkörper','Upper body'],['Unterkörper','Lower body'],['Ganzkörper','Full body'],['Arme','Arms'],['Brust','Chest'],['Rücken','Back'],['Beine','Legs'],['Schultern','Shoulders'],
  ['Übung suchen','Search exercises'],['Eigene Übung erstellen','Create custom exercise'],['Alle Muskelgruppen','All muscle groups'],['Alphabetischer Schnellzugriff','Alphabetical quick navigation'],['Übung bearbeiten','Edit exercise'],['Satzpause (Sek.)','Rest time (sec)'],['Erholung (h)','Recovery (h)'],['Notiz','Note'],['Name','Name'],['z. B. Arme','e.g. Arms'],['Trainingstag','Workout day'],['Dein Training','Your training'],['Erstelle deinen ersten Trainingsplan','Create your first workout plan'],['Keine Trainingspläne','No workout plans'],['Trainingsaktivität','Workout activity'],['Widget anpassen','Customize widget'],['Widget verschieben','Move widget'],['Zum Löschen hier ablegen','Drop here to remove'],['Wiederherstellen','Restore'],['Löschen','Delete'],['Profil bearbeiten','Edit profile'],['Status setzen','Set status'],['Status ändern','Change status'],['Dein Status','Your status'],['Anzeigename','Display name'],['Biografie','Bio'],['Profilbild auswählen','Choose profile picture'],['Banner auswählen','Choose banner'],['Standardbanner','Default banner'],['Lokales Profil auf diesem Gerät','Local profile on this device'],['Dein Trainingsprofil','Your training profile'],['Bei Setwright anmelden','Sign in to Setwright'],['Konto erstellen','Create account'],['Anmeldung','Sign in'],['Registrieren','Create account'],['Mit Google anmelden','Continue with Google'],['Mit Apple','Continue with Apple'],['E-Mail','Email'],['Passwort','Password'],['Benutzername','Username'],['Abmelden','Sign out'],['Abmelden?','Sign out?'],['Konto und Datensicherung','Account and backup'],['Konto löschen','Delete account'],['Cloud-Sicherung','Cloud backup'],['Jetzt synchronisieren','Sync now'],['Cloud-Sicherung aktuell','Cloud backup is up to date'],['Lokale Daten übernehmen','Use local data'],['Cloud-Stand wiederherstellen','Restore cloud backup'],['Datenschutzhinweise','Privacy notice'],['Nutzungsbedingungen','Terms of use'],['Ich stimme den','I agree to the'],['zu und habe die','and have read the'],['gelesen.',''],['Trainingstagebuch','Workout log'],['Trainingsstand','Workout data'],['Deine Daten bleiben lokal verfügbar.','Your data remains available on this device.'],
  ['Das Archiv ist leer.','The archive is empty.'],['Trainingspläne importieren','Import workout plans'],['Einheit verwerfen?','Discard workout?'],['Ja, Einheit verwerfen','Yes, discard workout'],['Zurück','Back'],['Bisherigen Plan ersetzen?','Replace current plan?'],['Bisherigen Plan archivieren','Archive current plan'],['Bisherigen Plan löschen','Delete current plan'],['Archivierte Trainingspläne','Archived workout plans'],['Archivierten Plan löschen?','Delete archived plan?'],['Plan löschen','Delete plan'],['Trainingsdaten zurücksetzen','Reset workout data'],['Trainingsdaten löschen','Delete workout data'],['Konto endgültig löschen','Permanently delete account'],['Abbrechen','Cancel'],
  ['Anmeldung über Google und neue Konten werden freigeschaltet, sobald veröffentlichte Datenschutz- und Nutzungsbedingungen samt Dokumentversion eingetragen sind.','Google sign-in and new accounts will be enabled once published privacy and terms pages, with a document version, are configured.'],['Für neue Konten fehlen noch die veröffentlichten Nutzungsbedingungen und Datenschutzhinweise.','Published terms and privacy notices are still required before creating an account.'],['Bitte bestätige zuerst die Nutzungsbedingungen und Datenschutzhinweise.','Please accept the terms and privacy notice first.'],['Bestätige deine E-Mail-Adresse. Kehre danach zur App zurück und melde dich an.','Confirm your email address, then return to the app and sign in.'],['E-Mail oder Passwort ist falsch. Hast du deine E-Mail schon bestätigt?','Email or password is incorrect. Have you confirmed your email?'],['Die Kontoanmeldung ist in diesem Build noch nicht verbunden. Deine Trainingsdaten bleiben lokal verfügbar.','Account sign-in is not connected in this build. Your workout data remains on this device.'],['Die Daten wurden synchronisiert.','Your data has been synced.'],['Cloud-Sicherung aktuell','Cloud backup is up to date'],['Lokale Daten erstmals im Konto sichern?','Back up local data to this account?'],['Wähle, welchen Stand du verwenden möchtest.','Choose which version of your data to use.'],['Offline · Änderungen bleiben auf diesem Gerät.','Offline · Changes stay on this device.'],['Die Einstellungen sind ungültig.','Settings are invalid.'],['Ein Sicherungskonflikt ist aufgetreten.','A backup conflict occurred.'],['Die Sicherung konnte nicht geladen werden.','The backup could not be loaded.'],['Dein Benutzername ist bereits vergeben.','That username is already taken.'],['Nutze 3 bis 24 Buchstaben, Zahlen oder Unterstriche.','Use 3 to 24 letters, numbers, or underscores.'],['Profil schließen','Close profile'],['Profil lokal testen','Preview local profile'],['Status speichern','Save status'],['Fjord','Fjord'],['Bernstein','Amber'],['Violett','Violet'],['Wald','Forest'],['Profilbild entfernen','Remove profile picture'],['Banner entfernen','Remove banner'],['Eigenes Banner','Custom banner'],['Profilbild','Profile picture'],['Biografie','Bio'],['Cloud-Sicherung durch lokale Daten ersetzen','Replace cloud backup with local data'],['Lokale Daten übernehmen','Use local data'],['Cloud-Stand durch lokale Daten ersetzen','Replace cloud backup with local data'],['Konto und Cloud-Daten dauerhaft löschen','Permanently delete account and cloud data'],['Dein Setwright-Konto, dein Benutzername und deine Cloud-Sicherung werden dauerhaft gelöscht. Der Trainingsstand auf diesem Gerät bleibt lokal verfügbar.','Your Setwright account, username, and cloud backup will be permanently deleted. Workout data on this device will remain.'],['Letzter Abgleich','Last sync'],['Cloud-Sicherung aktuell','Cloud backup is up to date'],['Name des Trainingstags','Workout day name'],['Laufendes Training öffnen','Open active workout'],['Neuer Trainingstag','New workout day'],['Einheit verwerfen','Discard workout'],['Trainingstag löschen','Delete workout day'],['Trainingsübersicht','Workout overview'],['Trainingstag','Workout day'],['Erholung (h)','Recovery (h)'],['Übungen suchen','Search exercises'],['Nach oben','Move up'],['Nach unten','Move down'],['Ziehen oder mit Pfeiltasten verschieben','Drag or use arrow keys to move'],['Punktnebel','Dot fade'],['Gym Motivation','Gym motivation'],['Einhorn & Sonnenschein','Unicorn & sunshine'],['Black Lives Matter','Black Lives Matter'],['LGBTQ+','LGBTQ+'],['Gewichtsauswahl','Weight selector'],['Satzpause überspringen','Skip rest'],['Das ist keine vollständige Sicherungsdatei.','This is not a complete backup file.'],['Die Datei konnte nicht gelesen werden.','The file could not be read.'],['JSON-Sicherung exportieren','Export JSON backup'],['Vollständige Sicherung','Full backup'],['Trainingspläne als CSV exportieren','Export workout plans as CSV'],['Daten importieren','Import data'],['Datei auswählen','Choose file'],['Keine passenden Übungen gefunden.','No matching exercises found.'],['Eigene Übung','Custom exercise'],['Übung hinzufügen','Add exercise'],['Übung entfernen','Remove exercise'],['Erstelle einen Trainingsplan, um loszulegen.','Create a workout plan to get started.'],['Noch keine Widgets','No widgets yet'],['Widgets ordnen','Arrange widgets'],['Abmelden','Sign out'],['Konto löschen','Delete account'],['Anmelden','Sign in'],['Importieren','Import'],['Exportieren','Export'],['Fertig','Done'],['Gespeichert','Saved'],['Ungültige Eingabe','Invalid value'],
  ['Montag','Monday'],['Dienstag','Tuesday'],['Mittwoch','Wednesday'],['Donnerstag','Thursday'],['Freitag','Friday'],['Samstag','Saturday'],['Sonntag','Sunday'],['Mo','Mon'],['Di','Tue'],['Mi','Wed'],['Do','Thu'],['Fr','Fri'],['Sa','Sat'],['So','Sun'],
];

// Strings used by widgets and the plan editor that are intentionally kept
// separate from the core navigation vocabulary above.
pairs.push(
  ['Diese Woche','This week'],['Einheiten','Workouts'],['Letztes Training','Last workout'],['Zuletzt gespeicherte Einheit','Last saved workout'],['Schnellstart','Quick start'],['Monat und Trainingstag','Month and workout day'],['Trainings pro Tag','Workouts per day'],['Trainings seit Montag','Workouts since Monday'],['Arbeitssätze · Woche','Working sets · week'],['Arbeitssätze seit Montag','Working sets since Monday'],['Aktuelle Streak','Current streak'],['Trainingstage in Folge','Consecutive training days'],['Tage in Folge','Consecutive days'],['Wochen in Folge','Consecutive weeks'],['Restzeit je Plan','Rest time by plan'],['Pläne direkt öffnen','Open plans directly'],['Regeneration','Recovery'],['Fenster abgelaufen','Window expired'],['Abgelaufen','Expired'],['Erholung','Recovery'],['Erholt','Recovered'],['Arme','Arms'],['Schultern','Shoulders'],['Kurzhantelbankdrücken','Dumbbell bench press'],['Schrägbank mit Kurzhanteln','Incline dumbbell press'],['Klimmzüge','Pull-ups'],['Langhantelrudern','Barbell row'],['Kurzhantelrudern','Dumbbell row'],['Seitheben Kurzhantel','Dumbbell lateral raise'],['Seitheben Kabel','Cable lateral raise'],['Wadenheben stehend','Standing calf raise'],['Wadenheben sitzend','Seated calf raise'],['Ausfallschritte','Lunges'],['Adduktorenmaschine','Hip adductor machine'],['Abduktorenmaschine','Hip abductor machine'],['Beinpresse','Leg press'],['Beinstrecker','Leg extension'],['Beinbeuger','Leg curl'],['Ruderergometer','Rowing machine'],['Fahrradergometer','Stationary bike'],['Laufband','Treadmill'],['Krafttraining','Strength training'],['Erstelle einen Trainingsplan','Create a workout plan'],['Trainingsplan erstellen','Create workout plan'],['Planname','Plan name'],['Name des Trainingstags','Workout day name'],['Plan speichern','Save plan'],['Plan erstellen','Create plan'],['Plan importieren','Import plan'],['Nach oben','Move up'],['Nach unten','Move down'],['Ziehen oder mit Pfeiltasten verschieben','Drag or use arrow keys to move'],['Groß · Quadrat','Large · square'],['Breit · Rechteck','Wide · rectangle'],['Klein · Quadrat','Small · square'],['anpassen','Customize'],['Panel anpassen','Customize panel'],['Widget hinzufügen','Add widget'],['Trainingspläne hinzufügen','Add workout plans'],['Noch keine Trainingspläne','No workout plans yet'],['Keine Einheit geplant','No workout scheduled'],['Der Trainingsplan wurde gespeichert.','Workout plan saved.'],['Workout plan','Workout plan'],['Daten importieren','Import data'],['Daten exportieren','Export data'],['Alle Daten exportieren','Export all data'],['CSV-Datei','CSV file'],['JSON-Datei','JSON file'],['Status wird nach 24 Stunden entfernt.','Status expires after 24 hours.'],['Lokal gespeichert','Saved locally'],['Cloud-Synchronisierung','Cloud sync'],['Zuletzt synchronisiert','Last synced'],['Anmeldung fehlgeschlagen','Sign-in failed'],['Kein Internetzugang','No internet connection'],['Bitte erneut versuchen.','Please try again.'],['Dein Profil','Your profile'],['Profil anzeigen','View profile'],['Profilbild ändern','Change profile picture'],['Banner ändern','Change banner'],['Profil speichern','Save profile'],['Vorschau','Preview'],['Aktiv','Active'],['Pausiert','Paused'],['Abmelden','Sign out'],['Konto löschen','Delete account'],['Gesamtes Trainingsvolumen','Total training volume'],['Gewichtsverlauf','Weight history'],['Wiederholungsverlauf','Rep history'],['Keine Trainingsdaten','No workout data'],['Noch keine Trainingsdaten','No workout data yet'],['Alle Muskelgruppen','All muscle groups'],['Schnellzugriff','Quick access'],['Woche','Week'],['Monat','Month'],['Jahr','Year'],['Wochentage','Weekdays'],['Profil- und Cloud-Sicherung','Profile and cloud backup'],['Allgemein','General'],['Exportieren','Export'],['Importieren','Import']
);

pairs.push(
  ['Satz hinzufügen','Add set'],['Satzpause','Rest'],['Übungen','exercises'],['Messwert','Measure'],
  ['Zeitraum','Period'],['Wiederholungen je Satz','Reps per set'],['Gesamt','All time'],['Alle','All'],
  ['Max. Gewicht','Max weight'],['Volumen','Volume'],['Geschätztes 1RM','Estimated 1RM'],
  ['Wiederholungen','Repetitions'],['Keine passenden Sätze gespeichert.','No matching sets saved yet.'],
  ['Pflichtübungen','required exercises'],['Training schließen','Close workout'],['Statistik','Statistics']
);

pairs.push(
  ['Lokalen Stand vor Wiederherstellung exportieren','Export local data before restoring'],
  ['Lokalen Stand vor der Wiederherstellung exportieren','Export local data before restoring'],
  ['CSV exportieren','Export CSV'],['JSON exportieren','Export JSON'],
  ['Gesamte App als JSON sichern','Back up all app data as JSON'],
  ['Setwright-Sicherung, CSV oder Plan-JSON importieren','Import a Setwright backup, CSV, or plan JSON'],
  ['Trainingspläne importieren und exportieren','Import and export workouts'],
  ['Möchtest du dich wirklich abmelden?','Are you sure you want to sign out?'],
  ['Angemeldet bleiben','Stay signed in'],['Sicherungsstatus wird geladen','Loading backup status'],
  ['Festlegen','Set'],['Fjord','Fjord'],['Status ändern','Change status'],['Status setzen','Set status'],
  ['Neuer Trainingstag','New workout day'],['Wochentag','Weekday'],['Name des Trainingstags','Workout day name'],
  ['Einheit verwerfen?','Discard workout?'],['Ja, Einheit verwerfen','Yes, discard workout'],
  ['Einheit eintragen','Save workout'],['Einheit verwerfen','Discard workout'],
  ['Eine vollständige Sicherung enthält Trainingspläne, Verlauf, laufende Einheiten, eigene Übungen, Widgets und Einstellungen.','A full backup includes workout plans, history, active sessions, custom exercises, widgets, and settings.'],
  ['Vollständige Sicherung erkannt:','Full backup found:'],['gespeicherte Einheiten','saved workouts'],
  ['Die aktuellen Daten auf diesem Gerät werden ersetzt.','Current data on this device will be replaced.'],
  ['Die Datei darf maximal 10 MB groß sein.','The file must be 10 MB or smaller.'],
  ['Der Status konnte nicht geladen werden.','The status could not be loaded.'],
  ['Lokales Profil auf diesem Gerät','Local profile on this device'],
  ['Profil bearbeiten','Edit profile'],['Profilbild auswählen','Choose profile picture'],
  ['Banner auswählen','Choose banner'],['Profilbild entfernen','Remove profile picture'],['Banner entfernen','Remove banner'],
  ['Cloud-Sicherung','Cloud backup'],['Konto und Datensicherung','Account and backup'],
  ['Benutzername','Username'],['Abmelden','Sign out'],['Konto löschen','Delete account'],
  ['Zur Kontolöschung anmelden','Sign in to delete account'],['Bestätige deine E-Mail-Adresse. Kehre danach zur App zurück und melde dich an.','Confirm your email address, then return to the app and sign in.'],
  ['Pläne exportieren','Export plans'],['Import','Import'],['Export','Export'],
  ['Die Datei konnte nicht geteilt werden:','Could not share the file:'],['Eine CSV-Zeile enthält offene Anführungszeichen.','A CSV row contains an unclosed quote.'],
  ['Jeder Trainingstag braucht einen Namen und mindestens eine Übung.','Each workout day needs a name and at least one exercise.'],
  ['Eine Übung hat keinen Namen.','An exercise is missing a name.'],['Keine Übungen gefunden.','No exercises found.'],
  ['Ein Sicherungskonflikt ist aufgetreten.','A backup conflict occurred.'],['Die Sicherung konnte nicht geladen werden.','The backup could not be loaded.'],
  ['Die Datei konnte nicht gelesen werden.','The file could not be read.'],['Das ist keine vollständige Setwright-Sicherung.','This is not a complete Setwright backup.'],
  ['Der Status ist offline. Änderungen bleiben auf diesem Gerät.','You are offline. Changes stay on this device.'],
  ['Lokalen Stand vor Wiederherstellung exportieren','Export local data before restoring'],
  ['Neue Version verfügbar','New version available'],['Satz','Set'],['Einträge','Entries'],['Letzter Wert','Latest value'],
  ['Training öffnen','Open workout'],['Plan öffnen','Open plan'],['Einstellungen öffnen','Open settings'],
  ['Training fortsetzen','Resume workout'],['Training pausieren','Pause workout'],['Training abbrechen','Cancel workout'],
  ['E-Mail oder Passwort ist falsch. Hast du deine E-Mail schon bestätigt?','Email or password is incorrect. Have you confirmed your email?'],
  ['Die Anmeldung ist fehlgeschlagen.','Sign-in failed.'],['Für diesen Zeitraum sind keine Einheiten gespeichert.','No workouts are saved for this period.']
);

const deToEn = new Map(pairs);
const enToDe = new Map(pairs.map(([de,en])=>[en,de]));
let observer;
let locale='de';

function replaceText(value, language) {
  const trimmed=value.trim();
  if(!trimmed)return value;
  const english = language==='en';
  const source = english ? (enToDe.get(trimmed) ?? trimmed) : (deToEn.has(trimmed) ? trimmed : enToDe.get(trimmed) ?? trimmed);
  let translated = english ? (deToEn.get(source) ?? source) : source;
  if(english){
    translated=translated
      .replace(/^(\d+) Einträge · Letzter Wert (.+)$/,'$1 entries · Latest value $2')
      .replace(/^(\d+) \/ (\d+) Pflichtübungen$/,'$1 / $2 required exercises')
      .replace(/^(\d+) Wochen in Folge$/,'$1 weeks in a row')
      .replace(/^(\d+) Übungen$/,'$1 exercises')
      .replace(/^(\d+) Wdh\.$/,'$1 reps')
      .replace(/^(\d+) Sätze$/,'$1 sets')
      .replace(/^(\d+) Sätze · (.+) Wdh\. · Pause (.+)$/,'$1 sets · $2 reps · Rest $3')
      .replace(/^(.+) · Satzpause (.+)$/,'$1 · Rest $2')
      .replace(/^Für (.+) gibt es noch keine passenden Sätze\.$/,'No matching sets for $1 yet.')
      .replace(/ Wdh\./g,' reps').replace(/ Sätze/g,' sets').replace(/Pause /g,'Rest ');
  } else {
    translated=translated
      .replace(/^(\d+) entries · Latest value (.+)$/,'$1 Einträge · Letzter Wert $2')
      .replace(/^(\d+) \/ (\d+) required exercises$/,'$1 / $2 Pflichtübungen')
      .replace(/^(\d+) weeks in a row$/,'$1 Wochen in Folge')
      .replace(/^(\d+) exercises$/,'$1 Übungen')
      .replace(/^(\d+) reps$/,'$1 Wdh.')
      .replace(/^(\d+) sets$/,'$1 Sätze')
      .replace(/^(\d+) sets · (.+) reps · Rest (.+)$/,'$1 Sätze · $2 Wdh. · Pause $3');
  }
  if(translated===trimmed)return value;
  const leading=value.match(/^\s*/)?.[0]??'';
  const trailing=value.match(/\s*$/)?.[0]??'';
  return leading+translated+trailing;
}

function translateTree(root, language) {
  const translateRuns=parent=>{
    let run=[];
    const flush=()=>{
      if(!run.length)return;
      const original=run.map(node=>node.nodeValue).join('');
      const translated=replaceText(original,language);
      if(translated!==original){run[0].nodeValue=translated;for(const node of run.slice(1))node.nodeValue='';}
      run=[];
    };
    for(const child of parent.childNodes??[]){
      if(child.nodeType===Node.TEXT_NODE)run.push(child);
      else {flush();if(child.nodeType===Node.ELEMENT_NODE)translateRuns(child);}
    }
    flush();
  };
  if(root.nodeType===Node.TEXT_NODE)translateRuns(root.parentNode);
  else translateRuns(root);
  const attrs=['aria-label','aria-description','title','placeholder'];
  const elements=root.nodeType===Node.ELEMENT_NODE?[root,...root.querySelectorAll('*')]:[...(root.querySelectorAll?.('*')??[])];
  for(const element of elements){
    for(const attr of attrs){const value=element.getAttribute(attr);if(value){const translated=replaceText(value,language);if(translated!==value)element.setAttribute(attr,translated);}}
  }
}

export function applyLanguage(language='de') {
  locale=language==='en'?'en':'de';
  document.documentElement.lang=locale;
  document.documentElement.dataset.language=locale;
  translateTree(document.body,locale);
  document.title=replaceText(document.title,locale);
  if(!observer){
    observer=new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='characterData')translateTree(record.target.parentNode,locale);
        for(const node of record.addedNodes??[])if(node.nodeType===Node.ELEMENT_NODE||node.nodeType===Node.TEXT_NODE)translateTree(node,locale);
        if(record.type==='attributes'&&record.target instanceof Element){const value=record.target.getAttribute(record.attributeName);if(value){const translated=replaceText(value,locale);if(translated!==value)record.target.setAttribute(record.attributeName,translated);}}
      }
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','aria-description','title','placeholder']});
  }
}

export function currentLocale(){return locale==='en'?'en-US':'de-DE';}
