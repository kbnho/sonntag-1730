// Alles, was Marius ändern möchte, steht hier.
window.CONFIG = {
  anpfiff: "2027-01-24T17:30:00+01:00",

  // Startelf vom 19.12.2026 gegen Frankfurt (ohne Torwart), Rückennummern Stand September 2026.
  // Vor dem Verschenken noch einmal kurz prüfen.
  team: [
    ["4", "Jarell", "Quansah"], ["12", "Edmond", "Tapsoba"], ["2", "Facundo", "Medina"], ["3", "Miguel", "Gutiérrez"],
    ["6", "Equi", "Fernández"], ["24", "Aleix", "García"], ["19", "Moussa", "Diaby"], ["30", "Ibrahim", "Maza"],
    ["9", "Afonso", "Moreira"], ["14", "Patrik", "Schick"],
  ],

  // Erscheint kurz nach „JOHANNA 1“ unter ihrem Namen.
  pointe: "Because she’s a keeper.",

  // Persönliche Nachricht (von Marius ausgewählt). Jede Zeile ist ein Absatz.
  nachricht: [
    "Johanna,",
    "unsere Jungs haben angerufen. Sie sagen, ohne ihre neue Nummer 1 laufen sie am 24. Januar nicht auf.",
    "Ich habe ihnen versprochen, dass du kommst. Block B1, Reihe 29, gleich neben mir. Trikot ist optional, Bratwurst ist Pflicht.",
  ],
  gruss: "Marius",

  // Stadionsprecher (ElevenLabs v4). Begrüßung und Startelf sind EINE Aufnahme; "marken" sind die Sekunden, in denen die
  // Spieler oben der Reihe nach aufgerufen werden. Wer Namen, Nummern oder Reihenfolge ändert, braucht eine neue Aufnahme.
  sprecher: {
    ordner: "media/sprecher/", elf: "guss_b", ende: 38.1,
    marken: [6.42, 10.3, 13.54, 16.78, 19.71, 22.86, 26.06, 28.91, 31.84, 34.7],
    fehlt: "11_fehlt", sorry: "12_sorry",
    ansage: "13_ansage_a",       // Auswahl: 13_ansage_a, 13_ansage_b
    johanna: "14_johanna_a",     // Auswahl: 14_johanna_a, _b, _c
  },
};
