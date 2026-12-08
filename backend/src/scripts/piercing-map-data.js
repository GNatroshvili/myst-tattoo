/**
 * What the site's piercing map showed before it was filled in from the admin
 * panel: for each place of the price list (by its English name), how long it
 * heals, how much it hurts, a few words about it and where it sits on the 3D
 * figure. `npm run seed:piercing-map` enters it (src/scripts/seed-piercing-map.js).
 *
 * A mark is [x, y, z, nx, ny, nz]: see src/models/PiercingPlace.js.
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
    marks: [[0.07844, 1.653, -0.016, 0.99271, 0, 0.1205]],
  },
  {
    place: "Transverse lobe",
    level: 2,
    healing: { en: "2–6 months", ka: "2–6 თვე" },
    text: {
      en: "A bar that runs sideways through the lobe instead of front to back. Still soft tissue, but a longer channel to heal.",
      ka: "ღერო ბიბილოში გვერდიდან გვერდზე გადის და არა წინიდან უკან. ისევ რბილი ქსოვილია, მაგრამ არხი გრძელია და უფრო დიდხანს ხორცდება.",
    },
    marks: [[0.07827, 1.647, -0.021, 0.99271, 0, 0.1205]],
  },
  {
    place: "Helix",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The upper rim of the ear. It is cartilage, so it heals slowly and dislikes being slept on.",
      ka: "ყურის ზედა კიდე. ხრტილია, ამიტომ ნელა ხორცდება და არ უყვარს, როცა მასზე გძინავს.",
    },
    marks: [[0.08129, 1.6945, -0.032, 0.99271, 0, 0.1205]],
  },
  {
    place: "Forward Helix",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The front of the rim, where the ear meets the head, just above the tragus. Often worn as two or three in a row.",
      ka: "ყურის კიდის წინა ნაწილი, სადაც ყური თავს უერთდება, ტრაგუსის ზემოთ. ხშირად ორს ან სამს ერთ რიგად იკეთებენ.",
    },
    marks: [[0.07347, 1.689, -0.0065, 0.99271, 0, 0.1205]],
  },
  {
    place: "Hidden Helix",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "Under the fold of the upper rim, so the jewelry hangs out from beneath it and the piercing itself is out of sight.",
      ka: "ყურის ზედა კიდის ნაკეცის ქვეშ კეთდება: სამკაული ქვემოდან ჩამოეკიდება, თავად პირსინგი კი არ ჩანს.",
    },
    marks: [[0.0753, 1.6935, -0.021, 0.99271, 0, 0.1205]],
  },
  {
    place: "Flat",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The flat stretch of cartilage between the rim and the inner fold: room for a larger stud or a small cluster.",
      ka: "ბრტყელი ხრტილი ყურის კიდესა და შიდა ნაკეცს შორის: ადგილია უფრო დიდი საყურისთვის ან პატარა კომპოზიციისთვის.",
    },
    marks: [[0.08083, 1.687, -0.0285, 0.99271, 0, 0.1205]],
  },
  {
    place: "Rook",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "Through the thick fold of cartilage in the upper inner ear. A strong, short pressure; it depends on the shape of your ear.",
      ka: "ყურის ზედა შიდა ნაწილის სქელ ხრტილოვან ნაკეცში გადის. ძლიერი, მოკლე ზეწოლაა; ყურის ფორმაზეა დამოკიდებული.",
    },
    marks: [[0.07676, 1.683, -0.016, 0.99271, 0, 0.1205]],
  },
  {
    place: "Snug",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "Through the inner ridge halfway down the ear. One of the more painful ear piercings, and not every ear has the ridge for it.",
      ka: "ყურის შიდა ქედში გადის, შუა სიმაღლეზე. ყურის ერთ-ერთი ყველაზე მტკივნეული პირსინგია და ყველა ყურს არ აქვს მისთვის საჭირო ქედი.",
    },
    marks: [[0.08187, 1.674, -0.0325, 0.99271, 0, 0.1205]],
  },
  {
    place: "Conch",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The bowl in the middle of the ear, for a stud or for a ring around the rim.",
      ka: "ყურის შუა ჩაღრმავება: საყურისთვის ან რგოლისთვის, რომელიც ყურის კიდეს შემოუვლის.",
    },
    marks: [[0.07723, 1.673, -0.022, 0.99271, 0, 0.1205]],
  },
  {
    place: "Tragus",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The small flap in front of the ear canal. Thick cartilage: more pressure than pain.",
      ka: "პატარა ხრტილი სასმენი არხის წინ. სქელია: უფრო ზეწოლას გრძნობ, ვიდრე ტკივილს.",
    },
    marks: [[0.07886, 1.673, -0.0035, 0.99271, 0, 0.1205]],
  },
  {
    place: "Antitragus",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "The small ridge opposite the tragus, just above the lobe. Thick cartilage in a small space, so it is felt more than most.",
      ka: "პატარა ქედი ტრაგუსის მოპირდაპირედ, ბიბილოს ზემოთ. სქელი ხრტილია პატარა ადგილზე, ამიტომ სხვებზე მეტად იგრძნობა.",
    },
    marks: [[0.07942, 1.66, -0.0245, 0.99271, 0, 0.1205]],
  },
  {
    place: "Industrial",
    level: 4,
    healing: { en: "9–12 months", ka: "9–12 თვე" },
    text: {
      en: "Two piercings in the upper ear joined by one long bar. Two holes heal at once, so it asks for patience and the right ear shape.",
      ka: "ორი პირსინგი ყურის ზედა ნაწილში, რომლებსაც ერთი გრძელი ღერო აერთებს. ორი ნახვრეტი ერთად ხორცდება, ამიტომ მოთმინება და შესაფერისი ფორმის ყური სჭირდება.",
    },
    marks: [[0.07547, 1.697, -0.0125, 0.99271, 0, 0.1205], [0.08261, 1.684, -0.037, 0.99271, 0, 0.1205]],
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
    marks: [[0.08239, 1.665, -0.036, 0.99271, 0, 0.1205]],
  },
  {
    place: "Eyebrow",
    level: 2,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "A surface piercing through the outer edge of the brow. Quick, and milder than it looks.",
      ka: "ზედაპირული პირსინგი წარბის გარეთა კიდეზე. სწრაფია და იმაზე მსუბუქი, ვიდრე ჩანს.",
    },
    marks: [[0.042, 1.7, 0.06851, 0.3429, 0, 0.93937]],
  },
  {
    place: "Bridge",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "Across the top of the nose, between the eyes. It goes through skin only, not bone or cartilage.",
      ka: "ცხვირის ზედა ნაწილში, თვალებს შორის. მხოლოდ კანში გადის, არა ძვალში ან ხრტილში.",
    },
    marks: [[0, 1.682, 0.0872, 0, 0, 1]],
  },
  {
    place: "Nostril",
    level: 3,
    healing: { en: "4–6 months", ka: "4–6 თვე" },
    text: {
      en: "Through the side of the nose, for a stud or a ring. A sharp pinch that passes quickly, often with watering eyes.",
      ka: "ცხვირის გვერდზე, საყურისთვის ან რგოლისთვის. მკვეთრი ჩხვლეტაა, რომელიც სწრაფად გადის; ხშირად თვალები გიცრემლდება.",
    },
    marks: [[0.01, 1.648, 0.08463, 0.43497, 0, 0.90045]],
  },
  {
    place: "Septum",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "Through the thin skin between the nostrils, not the cartilage. It can be flipped up out of sight.",
      ka: "ნესტოებს შორის თხელ კანში გადის, არა ხრტილში. შეგიძლია ზემოთ ამოატრიალო, რომ არ ჩანდეს.",
    },
    marks: [[0, 1.6435, 0.08845, 0, 0, 1]],
  },
  {
    place: "Medusa",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "In the dip above the upper lip. The area swells for the first few days.",
      ka: "ზედა ტუჩის ზემოთ, ღარში. პირველი რამდენიმე დღე ეს ადგილი შეშუპებულია.",
    },
    marks: [[0, 1.6355, 0.07627, 0, 0, 1]],
  },
  {
    place: "Monroe",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "Above the upper lip, off to one side, like a beauty mark. A flat disc sits on the inside.",
      ka: "ზედა ტუჩის ზემოთ, გვერდზე, ხალივით. შიგნიდან ბრტყელი დისკი აქვს.",
    },
    marks: [[0.017, 1.635, 0.07203, 0.29552, 0, 0.95534]],
  },
  {
    place: "Lip",
    level: 2,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "Through the lower lip, to the side or in the middle, for a ring or a stud. It swells at first, so the first jewelry is longer.",
      ka: "ქვედა ტუჩზე, გვერდზე ან შუაში, რგოლისთვის ან საყურისთვის. თავიდან შუპდება, ამიტომ პირველი სამკაული უფრო გრძელია.",
    },
    marks: [[0.0115, 1.624, 0.07734, 0.2474, 0, 0.96891]],
  },
  {
    place: "Vertical Labret",
    level: 3,
    healing: { en: "2–3 months", ka: "2–3 თვე" },
    text: {
      en: "A curved bar through the lower lip itself: one end shows on the lip, the other just below it. Nothing sits inside the mouth.",
      ka: "მოხრილი ღერო თავად ქვედა ტუჩში გადის: ერთი ბოლო ტუჩზე ჩანს, მეორე მის ქვემოთ. პირის შიგნით არაფერია.",
    },
    marks: [[0, 1.619, 0.07485, 0, 0, 1]],
  },
  {
    place: "Tongue",
    level: 3,
    healing: { en: "4–8 weeks", ka: "4–8 კვირა" },
    text: {
      en: "Through the middle of the tongue. It heals fast, but swells for the first week: soft food and a longer bar to begin with.",
      ka: "ენის შუაში გადის. სწრაფად ხორცდება, მაგრამ პირველ კვირას შუპდება: თავიდან რბილი საკვები და უფრო გრძელი ღერო დაგჭირდება.",
    },
    marks: [[0, 1.627, 0.07874, 0, 0, 1]],
  },
  {
    place: "Navel",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "Through the upper rim of the navel. Slow to heal, because clothes and movement rub it: loose waistbands help.",
      ka: "ჭიპის ზედა კიდეში გადის. ნელა ხორცდება, რადგან ტანსაცმელი და მოძრაობა ეხახუნება: თავისუფალი ქამარი გეხმარება.",
    },
    marks: [[0, 1.085, 0.12181, 0, 0, 1]],
  },
  {
    place: "Nipple (single)",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "A bar through the nipple, on one side or both. A sharp, brief pain, and a long, calm healing if it is left alone.",
      ka: "ღერო ძუძუსთავში, ერთ მხარეს ან ორივეზე. მკვეთრი, ხანმოკლე ტკივილია და ხანგრძლივი, მშვიდი შეხორცება, თუ ხელს არ ახლებ.",
    },
    marks: [[0.09, 1.315, 0.11551, 0, 0, 1]],
  },
  {
    place: "Nipples",
    level: 4,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "A bar through the nipple, on one side or both. A sharp, brief pain, and a long, calm healing if it is left alone.",
      ka: "ღერო ძუძუსთავში, ერთ მხარეს ან ორივეზე. მკვეთრი, ხანმოკლე ტკივილია და ხანგრძლივი, მშვიდი შეხორცება, თუ ხელს არ ახლებ.",
    },
    marks: [[0.09, 1.315, 0.11551, 0, 0, 1], [-0.09, 1.315, 0.11551, 0, 0, 1]],
  },
  {
    place: "Dermal",
    level: 3,
    healing: { en: "1–3 months", ka: "1–3 თვე" },
    text: {
      en: "A single point: an anchor sits under the skin and a top screws onto it. It can go almost anywhere flat, such as the collarbone, the chest or the cheekbone.",
      ka: "ერთი წერტილი: კანქვეშ ღუზა ჯდება და ზემოდან თავი ეხრახნება. თითქმის ნებისმიერ ბრტყელ ადგილზე კეთდება, მაგალითად ლავიწზე, მკერდზე ან ყვრიმალზე.",
    },
    marks: [[0.075, 1.425, 0.09422, 0, 0, 1]],
  },
  {
    place: "Surface piercing",
    level: 3,
    healing: { en: "6–12 months", ka: "6–12 თვე" },
    text: {
      en: "A flat bar under the skin with two ends showing, on the collarbone, the nape or the hip. The body can push it out in time, so the spot is chosen with care.",
      ka: "ბრტყელი ღერო კანქვეშ, რომლის ორი ბოლო ჩანს: ლავიწზე, კეფაზე ან თეძოზე. ორგანიზმმა დროთა განმავლობაში შეიძლება გამოდევნოს, ამიტომ ადგილი ფრთხილად ირჩევა.",
    },
    marks: [[-0.06, 1.44, 0.08975, 0, 0, 1], [-0.092, 1.446, 0.07048, 0, 0, 1]],
    bar: true,
  },
];
