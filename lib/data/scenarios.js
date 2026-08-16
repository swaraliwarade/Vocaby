// Conversation practice scenarios (German). Each script step:
//   [ aiTarget, aiEnglish, expectKeywords[], hint ]

export const SCENARIOS = [
  {
    id: 'cafe', emoji: '☕', title: 'Café',
    desc: 'Order a drink and a snack from the barista.',
    role: 'Barista',
    scripts: {
      de: [
        ['Guten Morgen! Was möchten Sie?', 'Good morning! What would you like?', ['kaffee', 'tee', 'wasser', 'saft', 'brot', 'käse', 'kuchen', 'möchte', 'hätte'], 'Try: "Ich möchte einen Kaffee, bitte." (I would like a coffee, please.)'],
        ['Möchten Sie etwas dazu?', 'Would you like anything with that?', ['ja', 'bitte', 'nein', 'danke'], 'Answer with ja/nein and bitte or danke.'],
        ['Das macht drei Euro.', 'That will be three euros.', ['drei', 'euro', 'okay', 'danke'], 'Numbers are useful here — how much is three euros in German?'],
        ['Vielen Dank! Auf Wiedersehen!', 'Thank you very much! Goodbye!', ['tschüss', 'auf wiedersehen', 'danke', 'wiedersehen'], 'Say goodbye: Tschüss!'],
      ],
    },
  },
  {
    id: 'airport', emoji: '✈️', title: 'Airport',
    desc: 'Check in and find your gate.',
    role: 'Airport staff',
    scripts: {
      de: [
        ['Guten Tag! Ihren Pass, bitte.', 'Good day! Your passport, please.', ['pass', 'bitte', 'hier'], 'Hand over your passport: "Hier, bitte." (Here you are.)'],
        ['Wohin fliegen Sie?', 'Where are you flying to?', ['nach', 'deutschland', 'japan', 'frankreich', 'spanien', 'indien', 'berlin', 'paris', 'tokio'], 'Fly to + city/country: "Nach Berlin."'],
        ['Ihr Flug ist um 10 Uhr.', 'Your flight is at 10 o\u2019clock.', ['zehn', 'uhr', 'danke', 'okay'], 'The flight is at 10 — acknowledge with Danke.'],
      ],
    },
  },
  {
    id: 'hotel', emoji: '🏨', title: 'Hotel',
    desc: 'Check in and ask about your room.',
    role: 'Receptionist',
    scripts: {
      de: [
        ['Guten Abend! Haben Sie eine Reservierung?', 'Good evening! Do you have a reservation?', ['ja', 'ich habe', 'reservierung', 'name'], 'Try: "Ja, ich habe eine Reservierung."'],
        ['Wie heißen Sie?', 'What is your name?', ['ich heiße', 'ich heisse', 'mein name', 'ich bin'], 'Give your name: "Ich heiße …"'],
        ['Ihr Zimmer ist im zweiten Stock.', 'Your room is on the second floor.', ['danke', 'gut', 'okay', 'wo'], 'Acknowledge: "Danke."'],
      ],
    },
  },
  {
    id: 'college', emoji: '🎓', title: 'College',
    desc: 'Meet a professor and talk about your studies.',
    role: 'Professor',
    scripts: {
      de: [
        ['Hallo! Was studierst du?', 'Hello! What do you study?', ['ich studiere', 'ich lerne', 'computer', 'ingenieur', 'medizin', 'mathematik'], 'Try: "Ich studiere Informatik." (I study computer science.)'],
        ['Warum lernst du Deutsch?', 'Why are you learning German?', ['weil', 'ich möchte', 'arbeit', 'deutschland', 'studium', 'interesse'], 'Explain why: "Weil ich in Deutschland studieren möchte."'],
        ['Wie lange lernst du schon?', 'How long have you been learning?', ['ein jahr', 'zwei jahre', 'monate', 'wochen', 'seit'], 'Answer with time: "Seit einem Jahr."'],
      ],
    },
  },
  {
    id: 'shopping', emoji: '🛍️', title: 'Shopping',
    desc: 'Buy something and ask the price.',
    role: 'Shop assistant',
    scripts: {
      de: [
        ['Hallo! Kann ich Ihnen helfen?', 'Hello! Can I help you?', ['ja', 'ich suche', 'ich möchte', 'bitte'], 'Try: "Ich suche ein Geschenk." (I\u2019m looking for a gift.)'],
        ['Wie viel kostet das?', 'How much does that cost?', ['kostet', 'euro', 'fünf', 'fuenf', 'zehn'], 'Ask the price — or say what you\u2019d like to pay.'],
        ['Das ist sehr schön. Möchten Sie es kaufen?', 'That\u2019s very nice. Would you like to buy it?', ['ja', 'ich kaufe', 'bitte', 'nein', 'danke'], 'Decide: "Ja, ich kaufe es."'],
      ],
    },
  },
  {
    id: 'directions', emoji: '🗺️', title: 'Asking for Directions',
    desc: 'Find your way to the station.',
    role: 'Passer-by',
    scripts: {
      de: [
        ['Entschuldigung, können Sie mir helfen?', 'Excuse me, can you help me?', ['entschuldigung', 'wo ist', 'wie komme ich', 'bahnhof', 'bitte'], 'Try: "Wo ist der Bahnhof?" (Where is the station?)'],
        ['Gehen Sie geradeaus und dann links.', 'Go straight ahead and then left.', ['danke', 'links', 'rechts', 'geradeaus', 'okay'], 'Acknowledge: "Danke!"'],
        ['Kein Problem! Viel Glück!', 'No problem! Good luck!', ['danke', 'tschüss', 'wiedersehen', 'auf'], 'Say goodbye: "Tschüss!"'],
      ],
    },
  },
  {
    id: 'interview', emoji: '💼', title: 'Job Interview',
    desc: 'Introduce yourself in a professional setting.',
    role: 'Interviewer',
    scripts: {
      de: [
        ['Guten Tag! Erzählen Sie mir etwas über sich.', 'Good day! Tell me something about yourself.', ['ich heiße', 'ich heisse', 'ich komme aus', 'ich bin', 'ich arbeite'], 'Introduce yourself: "Ich heiße … Ich komme aus …"'],
        ['Was können Sie gut?', 'What are you good at?', ['ich kann', 'gut', 'deutsch', 'englisch', 'computer', 'arbeiten'], 'Try: "Ich kann gut Deutsch sprechen."'],
        ['Warum möchten Sie hier arbeiten?', 'Why do you want to work here?', ['weil', 'ich möchte', 'interessant', 'lernen'], 'Explain why: "Weil die Arbeit interessant ist."'],
      ],
    },
  },
  {
    id: 'meeting', emoji: '🤝', title: 'Meeting Someone',
    desc: 'Meet someone new and make small talk.',
    role: 'New friend',
    scripts: {
      de: [
        ['Hallo! Ich bin Lukas. Und du?', 'Hello! I\u2019m Lukas. And you?', ['ich heiße', 'ich heisse', 'ich bin', 'mein name'], 'Introduce yourself: "Ich heiße …"'],
        ['Woher kommst du?', 'Where are you from?', ['ich komme aus', 'aus indien', 'aus deutschland', 'aus japan'], 'Say where you\u2019re from: "Ich komme aus Indien."'],
        ['Was machst du gerne?', 'What do you like to do?', ['ich', 'gerne', 'lesen', 'musik', 'sport', 'filme', 'lernen'], 'Say what you like: "Ich lese gerne Bücher."'],
      ],
    },
  },
];

export function getScenario(id) {
  return SCENARIOS.find((s) => s.id === id) || SCENARIOS[0];
}
