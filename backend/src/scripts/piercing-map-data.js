/**
 * The site's piercing map as it starts out: for each place of the price list
 * (by its English name), how long it heals, how much it hurts, a few words
 * about it and where it sits on the site's two 3D figures, the man (`male`)
 * and the woman (`female`). `npm run seed:piercing-map` enters it
 * (src/scripts/seed-piercing-map.js); after that the admin panel keeps it.
 *
 * A mark is [x, y, z, nx, ny, nz]: see src/models/PiercingPlace.js. The marks
 * were put on the figures of frontend/public/models/ (figure-male.bin,
 * figure-female.bin); a figure built to another shape needs them put again.
 */
// prettier-ignore
export const piercingMap = [
  {
    place: "Lobe",
    level: 1,
    healing: { en: "6–8 weeks", ka: "6–8 კვირა" },
    text: {
      en: "The classic first piercing: soft tissue, quick to heal and easy to live with.",
      ka: "კლასიკური პირველი პირსინგი: რბილი ქსოვილი, სწრაფად ხორცდება და მოვლაც ადვილია.",
    },
    male: [[0.07932, 1.6497, 0.04331, 0.88295, 0, 0.46947]],
    female: [[0.07664, 1.50904, 0.03637, 0.88295, 0, 0.46947]],
  },
  {
    place: "Transverse lobe",
    level: 2,
    healing: { en: "2–6 months", ka: "2–6 თვე" },
    text: {
      en: "A bar that runs sideways through the lobe instead of front to back. Still soft tissue, but a longer channel to heal.",
      ka: "ღერო ბიბილოში გვერდიდან გვერდზე გადის და არა წინიდან უკან. ისევ რბილი ქსოვილია, მაგრამ არხი გრძელია და უფრო დიდხანს ხორცდება.",
    },
    male: [[0.08014, 1.6446, 0.04193, 0.88295, 0, 0.46947]],
    female: [[0.07674, 1.50395, 0.03525, 0.88295, 0, 0.46947]],
  },
  {
    place: "Helix",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The upper rim of the ear. It is cartilage, so it heals slowly and dislikes being slept on.",
      ka: "ყურის ზედა კიდე. ხრტილია, ამიტომ ნელა ხორცდება და არ უყვარს, როცა მასზე გძინავს.",
    },
    male: [[0.08864, 1.6795, 0.02652, 0.88295, 0, 0.46947]],
    female: [[0.084, 1.53755, 0.01847, 0.88295, 0, 0.46947]],
  },
  {
    place: "Forward Helix",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The front of the rim, where the ear meets the head, just above the tragus. Often worn as two or three in a row.",
      ka: "ყურის კიდის წინა ნაწილი, სადაც ყური თავს უერთდება, ტრაგუსის ზემოთ. ხშირად ორს ან სამს ერთ რიგად იკეთებენ.",
    },
    male: [[0.07969, 1.686, 0.04781, 0.88295, 0, 0.46947]],
    female: [[0.07756, 1.54369, 0.04012, 0.88295, 0, 0.46947]],
  },
  {
    place: "Hidden Helix",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "Under the fold of the upper rim, so the jewelry hangs out from beneath it and the piercing itself is out of sight.",
      ka: "ყურის ზედა კიდის ნაკეცის ქვეშ კეთდება: სამკაული ქვემოდან ჩამოეკიდება, თავად პირსინგი კი არ ჩანს.",
    },
    male: [[0.08137, 1.6855, 0.03873, 0.88295, 0, 0.46947]],
    female: [[0.07799, 1.54318, 0.03097, 0.88295, 0, 0.46947]],
  },
  {
    place: "Flat",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The flat stretch of cartilage between the rim and the inner fold: room for a larger stud or a small cluster.",
      ka: "ბრტყელი ხრტილი ყურის კიდესა და შიდა ნაკეცს შორის: ადგილია უფრო დიდი საყურისთვის ან პატარა კომპოზიციისთვის.",
    },
    male: [[0.08405, 1.6833, 0.0345, 0.88295, 0, 0.46947]],
    female: [[0.07993, 1.54115, 0.02637, 0.88295, 0, 0.46947]],
  },
  {
    place: "Rook",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "Through the thick fold of cartilage in the upper inner ear. A strong, short pressure; it depends on the shape of your ear.",
      ka: "ყურის ზედა შიდა ნაწილის სქელ ხრტილოვან ნაკეცში გადის. ძლიერი, მოკლე ზეწოლაა; ყურის ფორმაზეა დამოკიდებული.",
    },
    male: [[0.08031, 1.676, 0.0393, 0.88295, 0, 0.46947]],
    female: [[0.07722, 1.53411, 0.03165, 0.88295, 0, 0.46947]],
  },
  {
    place: "Snug",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "Through the inner ridge halfway down the ear. One of the more painful ear piercings, and not every ear has the ridge for it.",
      ka: "ყურის შიდა ქედში გადის, შუა სიმაღლეზე. ყურის ერთ-ერთი ყველაზე მტკივნეული პირსინგია და ყველა ყურს არ აქვს მისთვის საჭირო ქედი.",
    },
    male: [[0.08646, 1.668, 0.03238, 0.88295, 0, 0.46947]],
    female: [[0.08279, 1.52647, 0.02488, 0.88295, 0, 0.46947]],
  },
  {
    place: "Conch",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The bowl in the middle of the ear, for a stud or for a ring around the rim.",
      ka: "ყურის შუა ჩაღრმავება: საყურისთვის ან რგოლისთვის, რომელიც ყურის კიდეს შემოუვლის.",
    },
    male: [[0.07221, 1.667, 0.03726, 0.88295, 0, 0.46947]],
    female: [[0.06936, 1.52547, 0.03014, 0.88295, 0, 0.46947]],
  },
  {
    place: "Tragus",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The small flap in front of the ear canal. Thick cartilage: more pressure than pain.",
      ka: "პატარა ხრტილი სასმენი არხის წინ. სქელია: უფრო ზეწოლას გრძნობ, ვიდრე ტკივილს.",
    },
    male: [[0.07331, 1.666, 0.04747, 0.88295, 0, 0.46947]],
    female: [[0.07183, 1.52468, 0.04062, 0.88295, 0, 0.46947]],
  },
  {
    place: "Antitragus",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The small ridge opposite the tragus, just above the lobe. Thick cartilage in a small space, so it is felt more than most.",
      ka: "პატარა ქედი ტრაგუსის მოპირდაპირედ, ბიბილოს ზემოთ. სქელი ხრტილია პატარა ადგილზე, ამიტომ სხვებზე მეტად იგრძნობა.",
    },
    male: [[0.08065, 1.658, 0.04062, 0.88295, 0, 0.46947]],
    female: [[0.07827, 1.51699, 0.03386, 0.88295, 0, 0.46947]],
  },
  {
    place: "Industrial",
    level: 4,
    healing: { en: "9–12 months", ka: "9–12 თვე" },
    text: {
      en: "Two piercings in the upper ear joined by one long bar. Two holes heal at once, so it asks for patience and the right ear shape.",
      ka: "ორი პირსინგი ყურის ზედა ნაწილში, რომლებსაც ერთი გრძელი ღერო აერთებს. ორი ნახვრეტი ერთად ხორცდება, ამიტომ მოთმინება და შესაფერისი ფორმის ყური სჭირდება.",
    },
    male: [[0.08037, 1.69, 0.04613, 0.88295, 0, 0.46947], [0.08929, 1.6848, 0.03003, 0.88295, 0, 0.46947]],
    female: [[0.07786, 1.5476, 0.03833, 0.88295, 0, 0.46947], [0.08466, 1.54263, 0.02166, 0.88295, 0, 0.46947]],
    bar: true,
  },
  {
    place: "Orbital",
    level: 3,
    healing: { en: "2–3 months in the lobe, 6–12 in cartilage", ka: "ბიბილოზე 2–3 თვე, ხრტილზე 6–12" },
    text: {
      en: "One ring through two holes set close together, on the lobe or along the rim.",
      ka: "ერთი რგოლი ორ ახლომდებარე ნახვრეტში, ბიბილოზე ან ყურის კიდეზე.",
    },
    male: [[0.08735, 1.671, 0.02719, 0.88295, 0, 0.46947]],
    female: [[0.08288, 1.52943, 0.01925, 0.88295, 0, 0.46947]],
  },
  {
    place: "Eyebrow",
    level: 2,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "A surface piercing through the outer edge of the brow. Quick, and milder than it looks.",
      ka: "ზედაპირული პირსინგი წარბის გარეთა კიდეზე. სწრაფია და იმაზე მსუბუქი, ვიდრე ჩანს.",
    },
    male: [[0.041, 1.7005, 0.14191, 0.34202, 0, 0.93969]],
    female: [[0.0393, 1.56213, 0.12496, 0.34202, 0, 0.93969]],
  },
  {
    place: "Bridge",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "Across the top of the nose, between the eyes. It goes through skin only, not bone or cartilage.",
      ka: "ცხვირის ზედა ნაწილში, თვალებს შორის. მხოლოდ კანში გადის, არა ძვალში ან ხრტილში.",
    },
    male: [[0, 1.689, 0.14647, 0, 0, 1]],
    female: [[0, 1.55334, 0.13446, 0, 0, 1]],
  },
  {
    place: "Nostril",
    level: 3,
    healing: { en: "4–6 months", ka: "4–6 თვე" },
    text: {
      en: "Through the side of the nose, for a stud or a ring. A sharp pinch that passes quickly, often with watering eyes.",
      ka: "ცხვირის გვერდზე, საყურისთვის ან რგოლისთვის. მკვეთრი ჩხვლეტაა, რომელიც სწრაფად გადის; ხშირად თვალები გიცრემლდება.",
    },
    male: [[0.0125, 1.648, 0.15915, 0.43837, 0, 0.89879]],
    female: [[0.01197, 1.51624, 0.14196, 0.43837, 0, 0.89879]],
  },
  {
    place: "Septum",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "Through the thin skin between the nostrils, not the cartilage. It can be flipped up out of sight.",
      ka: "ნესტოებს შორის თხელ კანში გადის, არა ხრტილში. შეგიძლია ზემოთ ამოატრიალო, რომ არ ჩანდეს.",
    },
    male: [[0, 1.63811, 0.15812, 0, 0, 1]],
    female: [[-0.00002, 1.50515, 0.14201, 0, 0, 1]],
  },
  {
    place: "Medusa",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "In the dip above the upper lip. The area swells for the first few days.",
      ka: "ზედა ტუჩის ზემოთ, ღარში. პირველი რამდენიმე დღე ეს ადგილი შეშუპებულია.",
    },
    male: [[0, 1.6275, 0.15475, 0, 0, 1]],
    female: [[0, 1.49672, 0.13951, 0, 0, 1]],
  },
  {
    place: "Monroe",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "Above the upper lip, off to one side, like a beauty mark. A flat disc sits on the inside.",
      ka: "ზედა ტუჩის ზემოთ, გვერდზე, ხალივით. შიგნიდან ბრტყელი დისკი აქვს.",
    },
    male: [[0.019, 1.6275, 0.14705, 0.29237, 0, 0.9563]],
    female: [[0.01793, 1.49546, 0.13067, 0.29237, 0, 0.9563]],
  },
  {
    place: "Lip",
    level: 2,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "Through the lower lip, to the side or in the middle, for a ring or a stud. It swells at first, so the first jewelry is longer.",
      ka: "ქვედა ტუჩზე, გვერდზე ან შუაში, რგოლისთვის ან საყურისთვის. თავიდან შუპდება, ამიტომ პირველი სამკაული უფრო გრძელია.",
    },
    male: [[0.013, 1.6115, 0.14793, 0.24192, 0, 0.9703]],
    female: [[0.01221, 1.48071, 0.13195, 0.24192, 0, 0.9703]],
  },
  {
    place: "Vertical Labret",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "A curved bar through the lower lip itself: one end shows on the lip, the other just below it. Nothing sits inside the mouth.",
      ka: "მოხრილი ღერო თავად ქვედა ტუჩში გადის: ერთი ბოლო ტუჩზე ჩანს, მეორე მის ქვემოთ. პირის შიგნით არაფერია.",
    },
    male: [[0, 1.608, 0.15123, 0, 0, 1]],
    female: [[0, 1.47673, 0.13461, 0, 0, 1]],
  },
  {
    place: "Tongue",
    level: 3,
    healing: { en: "4–8 weeks", ka: "4–8 კვირა" },
    text: {
      en: "Through the middle of the tongue. It heals fast, but swells for the first week: soft food and a longer bar to begin with.",
      ka: "ენის შუაში გადის. სწრაფად ხორცდება, მაგრამ პირველ კვირას შუპდება: თავიდან რბილი საკვები და უფრო გრძელი ღერო დაგჭირდება.",
    },
    male: [[0, 1.6168, 0.15025, 0, 0, 1]],
    female: [[0, 1.48586, 0.13445, 0, 0, 1]],
  },
  {
    place: "Navel",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "Through the upper rim of the navel. Slow to heal, because clothes and movement rub it: loose waistbands help.",
      ka: "ჭიპის ზედა კიდეში გადის. ნელა ხორცდება, რადგან ტანსაცმელი და მოძრაობა ეხახუნება: თავისუფალი ქამარი გეხმარება.",
    },
    male: [[0, 1.103, 0.12606, 0, 0, 1]],
    female: [[0, 1.01377, 0.12515, 0, 0, 1]],
  },
  {
    place: "Nipple (single)",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "A bar through the nipple, on one side or both. A sharp, brief pain, and a long, calm healing if it is left alone.",
      ka: "ღერო ძუძუსთავში, ერთ მხარეს ან ორივეზე. მკვეთრი, ხანმოკლე ტკივილია და ხანგრძლივი, მშვიდი შეხორცება, თუ ხელს არ ახლებ.",
    },
    male: [[0.098, 1.312, 0.13705, 0, 0, 1]],
    female: [[0.09, 1.205, 0.14986, 0, 0, 1]],
  },
  {
    place: "Nipples",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "A bar through the nipple, on one side or both. A sharp, brief pain, and a long, calm healing if it is left alone.",
      ka: "ღერო ძუძუსთავში, ერთ მხარეს ან ორივეზე. მკვეთრი, ხანმოკლე ტკივილია და ხანგრძლივი, მშვიდი შეხორცება, თუ ხელს არ ახლებ.",
    },
    male: [[0.098, 1.312, 0.13705, 0, 0, 1], [-0.098, 1.312, 0.13705, 0, 0, 1]],
    female: [[0.09, 1.205, 0.14986, 0, 0, 1], [-0.09, 1.205, 0.14986, 0, 0, 1]],
  },
  {
    place: "Dermal",
    level: 3,
    healing: { en: "1–3 months", ka: "1–3 თვე" },
    text: {
      en: "A single point: an anchor sits under the skin and a top screws onto it. It can go almost anywhere flat, such as the collarbone, the chest or the cheekbone.",
      ka: "ერთი წერტილი: კანქვეშ ღუზა ჯდება და ზემოდან თავი ეხრახნება. თითქმის ნებისმიერ ბრტყელ ადგილზე კეთდება, მაგალითად ლავიწზე, მკერდზე ან ყვრიმალზე.",
    },
    male: [[0.075, 1.445, 0.08966, 0, 0, 1]],
    female: [[0.06891, 1.33779, 0.07101, 0, 0, 1]],
  },
  {
    place: "Surface piercing",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "A flat bar under the skin with two ends showing, on the collarbone, the nape or the hip. The body can push it out in time, so the spot is chosen with care.",
      ka: "ბრტყელი ღერო კანქვეშ, რომლის ორი ბოლო ჩანს: ლავიწზე, კეფაზე ან თეძოზე. ორგანიზმმა დროთა განმავლობაში შეიძლება გამოდევნოს, ამიტომ ადგილი ფრთხილად ირჩევა.",
    },
    male: [[-0.06, 1.462, 0.08261, 0, 0, 1], [-0.092, 1.468, 0.07783, 0, 0, 1]],
    female: [[-0.05495, 1.3502, 0.07013, 0, 0, 1], [-0.08189, 1.35049, 0.06181, 0, 0, 1]],
    bar: true,
  },
];
