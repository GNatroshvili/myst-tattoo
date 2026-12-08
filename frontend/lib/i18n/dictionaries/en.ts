/** English copy. `ka.ts` must mirror this shape exactly (it is typed against it). */
export const en = {
  meta: {
    title: "Tattoo & Piercing Studio in Tbilisi | Myst Tattoo Studio",
    description:
      "Tattoo shop in Tbilisi: custom tattoos drawn by our own artists and piercing with titanium jewelry. Highly rated on Google Maps, open daily 12:00–21:00.",
    keywords: ["tattoo Tbilisi", "tattoo studio Tbilisi", "tattoo shop Tbilisi", "tattoo artists Tbilisi", "custom tattoos Tbilisi", "piercing Tbilisi", "piercing studio Tbilisi", "Myst Tattoo Studio"],
  },
  common: {
    homeAria: "Myst Tattoo Studio — home",
    bookNow: "Book Now",
    bookAppointment: "Book an Appointment",
    ourArtists: "Our Artists",
    clearFilters: "Clear filters",
  },
  nav: {
    mainAria: "Main",
    mobileAria: "Mobile",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    home: "Home",
    about: "About",
    artists: "Artists",
    tattoos: "Tattoos",
    piercing: "Piercing",
    course: "Course",
    blog: "Blog",
  },
  langSwitcher: {
    aria: "Language",
  },
  hero: {
    eyebrow: "Tattoo / Piercing / Art",
    titleLine1: "Tattoos &",
    titleLine2: "Piercings",
    subtitle: "In Tbilisi",
    tagline:
      "Myst Tattoo Studio — custom tattooing by artists who draw every design themselves, and piercing under the same roof.",
  },
  quickLinks: {
    aria: "Explore",
    tattoos: "Tattoos",
    piercing: "Piercing",
    artists: "Our Artists",
    info: "Info & Care",
  },
  /**
   * What the studio does, in a few lines, on the home page: each line leads to
   * the page that shows it. `items` are in the order of the section's links
   * (components/StudioServices.tsx): tattoos, piercing, booking, artists.
   */
  studio: {
    eyebrow: "Myst / Studio",
    title: "Myst Tattoo Studio in Tbilisi",
    lead:
      "We're a tattoo shop and piercing studio at 23 Akaki Shanidze St, open every day from 12:00 to 21:00. Whether we're the best tattoo studio in Tbilisi is for our guests to say — their reviews are on Google Maps.",
    /** One line per thing the studio does; the component gives each its link (components/StudioServices.tsx). */
    items: {
      tattoos: {
        title: "Custom tattoos",
        text: "Your idea, designed and tattooed by our own artists: small and minimalist pieces, fine line, realistic work and blackwork.",
        link: "See the tattoos",
      },
      piercing: {
        title: "Piercing",
        text: "Ear, nose, facial and body piercing. Prices are listed on the piercing page and include standard titanium jewelry.",
        link: "See piercing prices",
      },
      consultation: {
        title: "Cover-ups & consultation",
        text: "An old tattoo can be reworked or covered. Every new one starts with a consultation, where the artist goes over the design and the price.",
        link: "Book a consultation",
      },
      artists: {
        title: "Tattoo artists",
        text: "Each artist has their own hand and style. See their work, then book with the one whose style fits your idea.",
        link: "Meet the artists",
      },
    },
  },
  /** A few pieces on the home page; each opens the full gallery. */
  featured: {
    eyebrow: "Myst / Selected work",
    title: "Featured projects",
    viewAll: "View all tattoos",
    openGallery: "Open tattoo gallery",
    previous: "Previous projects",
    next: "Next projects",
  },
  vouchers: {
    titleLine1: "Gift",
    titleLine2: "Vouchers",
    text: "A meaningful gift for someone special.",
    cta: "Get a Voucher",
    /** The pre-filled WhatsApp message the button opens. */
    message: "Hi Myst! I'd like to get a gift voucher.",
  },
  /** The studio on Google Maps: a map, its rating and reviews (home page). */
  reviews: {
    eyebrow: "Myst / On Google Maps",
    title: "Reviews & Location",
    allReviews: "All reviews",
    ratingLabel: "Guest rating",
    /** read out for a row of stars; {rating} is "5" or "4.8" */
    stars: "Rated {rating} out of 5",
    countOne: "1 review",
    countMany: "{count} reviews",
    directions: "Get directions",
    writeReview: "Write a review",
    mapAria: "Map: where the studio is",
    openMap: "Open in Google Maps",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    readOnGoogle: "Read on Google Maps",
    translated: "Translated by Google",
    previous: "Previous reviews",
    next: "Next reviews",
    /** under the reviews; "Google Maps" follows it */
    sourceNote: "The most relevant reviews, as chosen by",
  },
  /** Frequently asked questions (home page). The questions and answers come from the admin panel. */
  /** The row of figures on the home page; the figures and their lines come from the admin panel. */
  stats: {
    aria: "The studio in numbers",
  },
  faq: {
    eyebrow: "Myst / FAQ",
    title: "Frequently asked questions",
    lead: "Short answers to what we're asked most often. Something else on your mind? Write to us.",
    ask: "Ask on WhatsApp",
  },
  idea: {
    title: "Tell us your idea",
    lead: "Fill in the form and a ready-made WhatsApp message opens. We'll reply to agree the details.",
    steps: [
      { title: "Send your idea", text: "A few words is enough: design, placement, size." },
      { title: "Talk it through", text: "The artist replies to go over the details and the price." },
      { title: "Meet at the studio", text: "We agree on a day and time." },
    ],
    directTitle: "Prefer to message us directly?",
    whatsapp: "WhatsApp",
    instagramDm: "Instagram DM",
  },
  /** The booking page: the form above on a page of its own. */
  book: {
    metaTitle: "Book a Visit",
    backHome: "Back to Home",
  },
  form: {
    aria: "Booking request",
    name: "Your name",
    service: "Service",
    /** in the order of `bookServices` (lib/i18n/config): a booking link picks one by its place */
    services: ["Tattoo Consultation", "Piercing", "Gift Card"],
    idea: "Idea",
    optional: "(optional)",
    ideaPlaceholder: "e.g. moon and stars, fine line, wrist, ~5 cm",
    day: "Preferred days",
    /** beside the label: how many days may be picked */
    dayLimit: "(up to 3)",
    /** read out for a picked day's chip; pressing it un-picks the day */
    removeDay: "Remove {day}",
    today: "Today",
    tomorrow: "Tomorrow",
    /** the button that opens the calendar, for a date past the row of days */
    otherDate: "Later date",
    calendar: {
      title: "Choose a date",
      previousMonth: "Previous month",
      nextMonth: "Next month",
      /** the button that closes the calendar */
      done: "Done",
    },
    time: "Time of day",
    times: ["Morning", "Afternoon", "Evening"],
    submit: "Send on WhatsApp",
    /** On the booking page, when it was opened from an artist's card or profile. */
    artist: "Artist",
    /** read out for the artist's chip; pressing it books without a chosen artist */
    removeArtist: "Remove {artist}",
    /** Where on the body: picked on the 3D figure (components/PlacementPicker.tsx). */
    placement: "Placement",
    placementChoose: "Choose on the 3D figure",
    placementChange: "Change",
    /** read out for the placement's chip; pressing it drops the place */
    removePlacement: "Remove {placement}",
    placementPicker: {
      title: "Where on the body?",
      hint: "Turn the figure and tap the place, or pick it from the list.",
      figureAria: "A 3D figure of the body: tap a part to choose it",
      noWebgl: "Your browser could not draw the 3D figure. Pick the place from the list.",
      done: "Done",
    },
    /** Lines of the pre-filled WhatsApp message; {placeholders} are filled in. */
    message: {
      greeting: "Hi Myst! I'd like to book: {service}.",
      /** only when the booking is with a chosen artist */
      artist: "Artist: {artist}",
      name: "Name: {name}",
      idea: "Idea: {idea}",
      /** only when a place was picked on the 3D figure */
      placement: "Placement: {placement}",
      day: "Preferred day: {day}",
      /** when more than one day is picked; {days} are separated by "; " */
      days: "Preferred days: {days}",
      time: "Time of day: {time}",
    },
  },
  artists: {
    metaTitle: "Tattoo & Piercing Artists in Tbilisi",
    metaDescription:
      "Professional tattoo artists in Tbilisi, each with their own hand and style. Meet the artists of Myst Tattoo Studio, see their work and book a session.",
    eyebrow: "Myst / Artists",
    title: "Our Artists",
    subtitle: "In Tbilisi",
    lead:
      "Meet the people behind the work: the professional tattoo and piercing artists of Myst. Each has their own hand and their own style — find the one whose work speaks to you.",
    gridAria: "Artists",
    photoAria: "Artist photo placeholder",
    photoLabel: "Artist photo",
    /** what an artist's photo shows, for image search and screen readers; {name} is filled in */
    photoAlt: "{name}, artist at Myst Tattoo Studio in Tbilisi",
    openProfile: "Open artist profile",
    /** Shown while no artists have been added in the admin panel. */
    emptyTitle: "Artists coming soon",
    emptyText: "We're putting the team's profiles together. Check back shortly.",
    viewProfile: "View profile",
    book: "Book",
    /** Beside the styles on the card of an artist who does piercings. */
    piercingTag: "Piercing",
    ctaTitleLine1: "Not sure",
    ctaTitleLine2: "who to choose?",
    ctaText: "Tell us your idea and we'll suggest the artist whose style fits it best.",
    cta: "Contact Us",
  },
  /** One artist's profile page. {name} is filled in; the description is used while the artist has no bio. */
  artist: {
    metaTitleTattoo: "{name} — Tattoo Artist in Tbilisi",
    metaTitlePiercer: "{name} — Piercing Artist in Tbilisi",
    metaDescription:
      "{name} is an artist at Myst Tattoo Studio in Tbilisi. See their style and the work they've done at the studio, then book a visit with them.",
    /** what the artist does, as search engines are told */
    jobTattoo: "Tattoo artist",
    jobPiercer: "Piercer",
    back: "All artists",
    eyebrow: "Myst / Artist",
    book: "Book with this artist",
    seeWorks: "See works",
    worksTitle: "Works",
    worksLead: "Everything this artist has tattooed at Myst.",
    filterAria: "Filter by style",
    allWorks: "All works",
    countOne: "Showing 1 work",
    countMany: "Showing {count} works",
    noWorks: "No works have been added yet.",
    piercingsTitle: "Piercings",
    piercingsLead: "Piercings this artist has done at Myst.",
    ctaTitleLine1: "Want a piece",
    ctaTitleLine2: "by this artist?",
    ctaText: "Send us your idea and we'll agree the design, placement and size.",
    allTattoos: "All Tattoos",
  },
  tattoos: {
    metaTitle: "Custom Tattoos in Tbilisi — Portfolio",
    metaDescription:
      "Custom tattoo design by Myst artists in Tbilisi: small, minimalist, fine line, realistic and blackwork tattoos. Browse the portfolio and book a consultation.",
    eyebrow: "Myst / Portfolio",
    title: "Tattoos",
    subtitle: "Made in Tbilisi",
    lead:
      "Every tattoo featured here is an original design created by our artists. From delicate minimalist pieces to large-scale projects, we work across a wide range of styles, offering both black & grey and color tattoos, as well as cover-ups. Whatever your idea, we're here to bring it to life.",
    filtersAria: "Filters",
    artistLabel: "Artist",
    styleLabel: "Style",
    /** over a tattoo's styles in its details, when it has more than one */
    stylesLabel: "Styles",
    allArtists: "All artists",
    allStyles: "All styles",
    countOne: "Showing 1 tattoo",
    countMany: "Showing {count} tattoos",
    galleryAria: "Tattoo gallery",
    /** What a photo shows, for screen readers; {style} and {artist} are filled in. */
    photoAlt: "{style} tattoo",
    photoAltBy: "{style} tattoo by {artist}",
    /** the same for a tattoo whose style is no longer in the list */
    photoAltPlain: "Tattoo",
    photoAltPlainBy: "Tattoo by {artist}",
    /** Shown while no tattoos have been added in the admin panel. */
    noneTitle: "Tattoos coming soon",
    noneText: "We're adding our work to the gallery. Check back shortly.",
    /** Shown when the picked artist and style have no tattoo in common. */
    emptyTitle: "Nothing here yet",
    emptyText: "No work matches this artist and style together. Try another combination.",
    showAll: "Show all tattoos",
    /** The details window that opens when a tattoo is picked. */
    modal: {
      open: "Open tattoo details",
      aria: "Tattoo details",
      eyebrow: "Myst / Tattoo",
      tattooedBy: "Tattooed by",
      viewProfile: "View profile",
      bookSimilar: "Book a similar tattoo",
      previous: "Previous",
      next: "Next",
      close: "Close",
    },
    ctaTitleLine1: "See something",
    ctaTitleLine2: "you love?",
    ctaText: "Send us your idea and we'll agree the design, placement and size.",
    /** Under the gallery: the styles and services in words, one note each (components/ServiceNotes.tsx). */
    notes: {
      eyebrow: "Myst / Styles",
      title: "Tattoo styles & services",
      lead:
        "A short guide to custom tattoos at Myst in Tbilisi: what each style looks like, what each service involves and what to send your artist first.",
      items: [
        {
          title: "Small & minimalist tattoos",
          text: "Initials, a date, a symbol or a few clean lines. For a small tattoo with words or numbers, send the exact text and, if you have one, a font you like.",
        },
        {
          title: "Fine line tattoos",
          text: "Thin, even lines for delicate drawings, flowers and script. The look is light and detailed, closer to a pen sketch than to bold ink.",
        },
        {
          title: "Realistic tattoos",
          text: "Portraits, animals and objects shaded to look lifelike. A sharp, well-lit reference photo gives the artist the detail to work from.",
        },
        {
          title: "Blackwork tattoos",
          text: "Solid black fills, bold lines and ornamental or geometric patterns. No color, just strong contrast between ink and skin.",
        },
        {
          title: "Custom tattoo design",
          text: "You only need an idea, a rough sketch or a few reference images to start. Your artist draws the design from what you send, and you agree on it before tattooing begins.",
        },
        {
          title: "Tattoo cover-ups & reworks",
          text: "Send a clear photo of the old tattoo along with its size. We'll tell you whether it can be covered with a new design or reworked and refreshed.",
        },
        {
          title: "Tattoo consultation",
          text: "Not sure yet about style, size or placement? Pick the consultation option in the booking form, or message us on Instagram, and talk it through before you decide.",
        },
        {
          title: "Tattoo prices",
          text: "Size, detail and style set the price, so there is no fixed list. Give the size in centimeters and the placement in your message, and your artist can price your piece.",
        },
      ],
    },
  },
  piercing: {
    metaTitle: "Piercing Studio in Tbilisi — Prices",
    metaDescription:
      "Ear, nose, facial and body piercing in Tbilisi by a professional piercer. See the price list, with standard titanium jewelry included, and book on WhatsApp.",
    eyebrow: "Myst / Piercing",
    title: "Piercing",
    subtitle: "In Tbilisi",
    lead:
      "Myst is a piercing studio as well as a tattoo studio: ear, nose, facial and body piercing, done by a professional piercer. Pick a zone to see its prices, then tell us when suits you and we'll agree a time.",
    pricesAria: "Zones and prices",
    zonesAria: "Piercing zones",
    priceNote: "Prices include standard titanium jewelry.",
    /** Shown for a zone that has no places yet. */
    noPlaces: "Prices for this zone are coming soon.",
    /** Shown while no zones have been added in the admin panel. */
    pricesEmptyTitle: "Prices coming soon",
    pricesEmptyText: "We're putting the price list together. Write to us and we'll tell you the price.",
    worksTitle: "Our work",
    worksLead: "Piercings done at the studio by our artists. Filter by zone.",
    filterAria: "Filter by zone",
    all: "All",
    countOne: "Showing 1 piercing",
    countMany: "Showing {count} piercings",
    /** What a photo shows, for screen readers; {place} and {artist} are filled in. */
    photoAlt: "{place} piercing",
    photoAltBy: "{place} piercing by {artist}",
    /** the same for a photo whose place is no longer in the list */
    photoAltPlain: "Piercing",
    photoAltPlainBy: "Piercing by {artist}",
    /** Shown while no piercing photos have been added in the admin panel. */
    worksEmptyTitle: "Piercings coming soon",
    worksEmptyText: "We're adding our work to the gallery. Check back shortly.",
    /** The window a piercing's photo opens: the same one the tattoos have. */
    modal: {
      open: "Open piercing details",
      aria: "Piercing details",
      eyebrow: "Myst / Piercing",
      /** over the place's name when it belongs to no zone; otherwise the zone's name stands there */
      placeLabel: "Placement",
      piercedBy: "Pierced by",
      viewProfile: "View profile",
      bookSimilar: "Book a similar piercing",
      previous: "Previous",
      next: "Next",
      close: "Close",
    },
    ctaTitleLine1: "Ready for a",
    ctaTitleLine2: "new piercing?",
    ctaText: "Tell us the placement you want and we'll agree a day and time.",
    /** Under the photos: the kinds of piercing in words, one note each (components/ServiceNotes.tsx). */
    notes: {
      eyebrow: "Myst / Placements",
      title: "Types of piercing",
      lead:
        "Before you book, see what each kind of piercing covers and what to mention in your message to your piercer.",
      items: [
        {
          title: "Ear piercing",
          text: "A first lobe piercing, or cartilage higher up the ear. Mention any piercings already in that ear, so the new one can be placed with them in mind.",
        },
        {
          title: "Nose piercing",
          text: "Nostril or septum, and for a nostril, the side you prefer. If you can't decide which suits your face, say so when you write, and your piercer can advise.",
        },
        {
          title: "Facial piercing",
          text: "Eyebrow, lip and other placements on the face. A photo of the look you have in mind, even on someone else, makes the exact spot easier to agree on.",
        },
        {
          title: "Body piercing",
          text: "Want a navel piercing or one elsewhere on the body? If it is not in the price list, ask about it on WhatsApp or Instagram first.",
        },
        {
          title: "Piercing prices & jewelry",
          text: "The price next to each placement already covers standard titanium jewelry. Find yours in the list above and book knowing the cost.",
        },
      ],
    },
  },
  /**
   * The pain map (app/[lang]/pain-map): a 3D figure coloured by how much a
   * tattoo hurts in each place. `zones` are keyed as in lib/pain-map.ts, and
   * `levels` are the names of its five levels, mildest first.
   */
  painMap: {
    metaTitle: "Tattoo Pain Map — Where Does a Tattoo Hurt Most?",
    metaDescription:
      "An interactive 3D tattoo pain chart: turn the figure, pick a placement and see how much a tattoo there tends to hurt, from mild to intense.",
    eyebrow: "Myst / Pain map",
    title: "Tattoo pain map",
    subtitle: "In 3D",
    lead:
      "Everyone asks the same thing first: will it hurt? Turn the figure and tap the part of the body you have in mind to see how a tattoo there usually feels, and why.",
    figureAria: "A 3D figure of the body, coloured by how much a tattoo hurts in each place",
    hint: "Drag to turn · tap a spot",
    legendAria: "Pain scale",
    legendLow: "Mild",
    legendHigh: "Intense",
    levelLabel: "Pain level",
    /** `{level}` is the number, 1 to 5 */
    levelOf: "{level} of 5",
    levels: ["Mild", "Noticeable", "Moderate", "Strong", "Intense"],
    promptTitle: "Pick a placement",
    promptText:
      "Turn the figure and tap the part of the body you are thinking of, or choose it from the list below.",
    zonesTitle: "All placements",
    /** Shown in place of the figure where the browser cannot draw in 3D. */
    noWebgl: "Your browser could not draw the 3D figure. Pick a placement from the list instead.",
    disclaimer:
      "Pain is personal: this map is a general guide, not a promise. A lot depends on the size and style of the tattoo, and on how you feel that day.",
    zones: {
      head: {
        name: "Head & face",
        text: "Thin skin right over the skull, with many nerve endings. The vibration is felt through the whole head.",
      },
      neck: {
        name: "Neck",
        text: "Thin, sensitive skin. The throat and the spine at the back are the sharpest spots; the sides are easier.",
      },
      shoulder: {
        name: "Shoulder",
        text: "The outer shoulder has plenty of muscle and few nerve endings. One of the easiest places for a first tattoo.",
      },
      chest: {
        name: "Chest",
        text: "The breastbone and the collarbones hurt most; the muscle to either side is calmer.",
      },
      ribs: {
        name: "Ribs",
        text: "Thin skin over bone that moves with every breath. Widely counted among the most painful placements.",
      },
      stomach: {
        name: "Stomach",
        text: "Soft, stretchy skin that is sensitive for most people. It gets easier towards the sides.",
      },
      upperBack: {
        name: "Upper back",
        text: "Thick skin over broad muscle makes it a comfortable place. The spine and the shoulder blades sting more.",
      },
      lowerBack: {
        name: "Lower back",
        text: "Moderate over the muscle to either side, sharper along the spine and just above the hips.",
      },
      hip: {
        name: "Hips",
        text: "The hip bone lies close to the surface, and the skin around it is sensitive.",
      },
      upperArm: {
        name: "Upper arm",
        text: "The outer arm is easy. The inner arm, towards the armpit, is noticeably more tender.",
      },
      elbow: {
        name: "Elbow",
        text: "Bone with almost nothing over it on the outside, and thin skin over nerves in the crease.",
      },
      forearm: {
        name: "Forearm",
        text: "A classic placement that most people sit through easily. It gets sharper near the wrist.",
      },
      hand: {
        name: "Hand & fingers",
        text: "Bones, tendons and many nerve endings under thin skin, the fingers included.",
      },
      thigh: {
        name: "Thigh",
        text: "The outer thigh is among the least painful places on the body. The inner thigh is much more sensitive.",
      },
      knee: {
        name: "Knee",
        text: "The kneecap in front, thin skin over nerves behind: hard on both sides.",
      },
      shin: {
        name: "Shin & calf",
        text: "The shin bone hurts more; the calf behind it is one of the easier spots.",
      },
      foot: {
        name: "Foot & ankle",
        text: "Thin skin directly over bones and tendons. The ankle is no easier.",
      },
    },
    ctaTitleLine1: "Found your",
    ctaTitleLine2: "placement?",
    ctaText: "Tell us the idea and the spot. The artist will go over the size, the design and the price with you.",
  },
  /** The home page's way into the 3D pages (components/Explore3d.tsx); `items` are keyed by page. */
  explore3d: {
    eyebrow: "Myst / 3D",
    title: "Explore in 3D",
    lead: "See your idea on the body, find the right placement and get to know the piercings, all before you book.",
    figureAria: "A 3D figure of the body, coloured by how much a tattoo hurts in each place",
    items: {
      tryOn: { title: "Try a design on", text: "Put a sketch on the 3D figure, or on your own photo." },
      painMap: { title: "Tattoo pain map", text: "See how much a tattoo hurts in each place." },
      piercingMap: { title: "Piercing map", text: "Every placement on a 3D figure, with healing times." },
      tour: { title: "Studio tour", text: "Look around the studio in 360°." },
    },
  },
  /** The try-on (app/[lang]/try-on): a design seen on the 3D figure, on a photo or in front of the camera. */
  tryOn: {
    metaTitle: "Try a Tattoo On — 3D Tattoo Preview",
    metaDescription:
      "See a tattoo design on the body before you get it: on a 3D figure, on your own photo or live in your camera. Free, and nothing is uploaded.",
    eyebrow: "Myst / Try-on",
    title: "Try a tattoo on",
    subtitle: "Before the needle",
    lead:
      "Choose one of our designs or bring your own sketch, and see it on the body: on the 3D figure, on a photo of your own skin, or live in your camera.",
    modesAria: "Where to try it",
    modeFigure: "3D figure",
    modeSkin: "Your photo or camera",
    figureAria: "A 3D figure of the body with the design on it",
    figureHint: "Tap the body to move the design · drag sideways to turn the figure",
    skinHint: "Drag the design to where you want it",
    noWebgl: "Your browser could not draw the 3D figure. Try the design on your own photo instead.",
    designTitle: "1 · Design",
    /** the names of the ready designs, in the order lib/sketch.ts draws them */
    samples: ["Star", "Moon", "Flower"],
    ownDesign: "Your sketch",
    upload: "Upload your sketch",
    uploadHint: "A dark drawing on a white background works best: the white is removed for you.",
    uploadError: "That file could not be read as a picture. Try a JPG or a PNG.",
    adjustTitle: "2 · Size and angle",
    size: "Size",
    rotation: "Rotation",
    opacity: "Ink strength",
    placedOn: "Placement",
    /** the colour of the 3D figure's skin */
    skinTone: "Figure colour",
    skinToneOther: "Other colour",
    photoUpload: "Upload a photo",
    photoAlt: "Your photo",
    camera: "Use the camera",
    cameraStop: "Stop the camera",
    cameraError: "The camera could not be opened. Allow it in your browser, or upload a photo instead.",
    skinEmpty: "Upload a photo of the place where you want the tattoo, or open your camera and point it there.",
    save: "Save the picture",
    privacy: "Your sketch, your photo and your camera's picture stay on your device: nothing is sent to us.",
    ctaTitleLine1: "Like how",
    ctaTitleLine2: "it looks?",
    ctaText: "Send us the idea. The artist will redraw it for your body and go over the size and the price.",
  },
  /**
   * The piercing map (app/[lang]/piercing-map): a 3D figure with a mark at
   * every placement, zone by zone. `zones` and `points` are keyed as in
   * lib/piercing-map.ts.
   */
  piercingMap: {
    metaTitle: "Piercing Map in 3D — Placements, Healing & Pain",
    metaDescription:
      "Explore ear, facial, body, dermal and surface piercings on a 3D figure: where each one sits, how long it takes to heal and how much it hurts.",
    eyebrow: "Myst / Piercing map",
    title: "Piercing map",
    subtitle: "In 3D",
    lead:
      "Not sure what a helix or a tragus is? Choose a part of the body, turn the figure and tap a gold mark to see where each piercing sits, how long it heals and how it feels.",
    figureAria: "A 3D figure of the body with a mark at every piercing placement",
    hint: "Choose a zone · drag to turn · tap a gold mark",
    zonesAria: "Zones of the body",
    zones: { ear: "Ear", face: "Face", body: "Body", dermal: "Dermal & surface" },
    healing: "Healing",
    promptTitle: "Pick a piercing",
    promptText: "Choose a zone above the figure, then tap a gold mark or pick a piercing from the list below.",
    noWebgl: "Your browser could not draw the 3D figure. Pick a piercing from the list instead.",
    prices: "See prices",
    disclaimer:
      "Healing times are typical ranges: yours depends on aftercare and on your body. Your piercer will go over it with you.",
    points: {
      lobe: {
        name: "Lobe",
        healing: "6–8 weeks",
        text: "The classic first piercing: soft tissue, quick to heal and easy to live with.",
      },
      transverseLobe: {
        name: "Transverse lobe",
        healing: "2–6 months",
        text: "A bar that runs sideways through the lobe instead of front to back. Still soft tissue, but a longer channel to heal.",
      },
      helix: {
        name: "Helix",
        healing: "6–12 months",
        text: "The upper rim of the ear. It is cartilage, so it heals slowly and dislikes being slept on.",
      },
      forwardHelix: {
        name: "Forward helix",
        healing: "6–12 months",
        text: "The front of the rim, where the ear meets the head, just above the tragus. Often worn as two or three in a row.",
      },
      hiddenHelix: {
        name: "Hidden helix",
        healing: "6–12 months",
        text: "Under the fold of the upper rim, so the jewelry hangs out from beneath it and the piercing itself is out of sight.",
      },
      flat: {
        name: "Flat",
        healing: "6–12 months",
        text: "The flat stretch of cartilage between the rim and the inner fold: room for a larger stud or a small cluster.",
      },
      rook: {
        name: "Rook",
        healing: "6–12 months",
        text: "Through the thick fold of cartilage in the upper inner ear. A strong, short pressure; it depends on the shape of your ear.",
      },
      snug: {
        name: "Snug",
        healing: "6–12 months",
        text: "Through the inner ridge halfway down the ear. One of the more painful ear piercings, and not every ear has the ridge for it.",
      },
      conch: {
        name: "Conch",
        healing: "6–12 months",
        text: "The bowl in the middle of the ear, for a stud or for a ring around the rim.",
      },
      tragus: {
        name: "Tragus",
        healing: "6–12 months",
        text: "The small flap in front of the ear canal. Thick cartilage: more pressure than pain.",
      },
      antitragus: {
        name: "Antitragus",
        healing: "6–12 months",
        text: "The small ridge opposite the tragus, just above the lobe. Thick cartilage in a small space, so it is felt more than most.",
      },
      industrial: {
        name: "Industrial",
        healing: "9–12 months",
        text: "Two piercings in the upper ear joined by one long bar. Two holes heal at once, so it asks for patience and the right ear shape.",
      },
      orbital: {
        name: "Orbital",
        healing: "2–3 months in the lobe, 6–12 in cartilage",
        text: "One ring through two holes set close together, on the lobe or along the rim.",
      },
      eyebrow: {
        name: "Eyebrow",
        healing: "2–3 months",
        text: "A surface piercing through the outer edge of the brow. Quick, and milder than it looks.",
      },
      bridge: {
        name: "Bridge",
        healing: "2–3 months",
        text: "Across the top of the nose, between the eyes. It goes through skin only, not bone or cartilage.",
      },
      nostril: {
        name: "Nostril",
        healing: "4–6 months",
        text: "Through the side of the nose, for a stud or a ring. A sharp pinch that passes quickly, often with watering eyes.",
      },
      septum: {
        name: "Septum",
        healing: "2–3 months",
        text: "Through the thin skin between the nostrils, not the cartilage. It can be flipped up out of sight.",
      },
      medusa: {
        name: "Medusa (philtrum)",
        healing: "2–3 months",
        text: "In the dip above the upper lip. The area swells for the first few days.",
      },
      monroe: {
        name: "Monroe",
        healing: "2–3 months",
        text: "Above the upper lip, off to one side, like a beauty mark. A flat disc sits on the inside.",
      },
      lip: {
        name: "Lip",
        healing: "2–3 months",
        text: "Through the lower lip, to the side or in the middle, for a ring or a stud. It swells at first, so the first jewelry is longer.",
      },
      verticalLabret: {
        name: "Vertical labret",
        healing: "2–3 months",
        text: "A curved bar through the lower lip itself: one end shows on the lip, the other just below it. Nothing sits inside the mouth.",
      },
      tongue: {
        name: "Tongue",
        healing: "4–8 weeks",
        text: "Through the middle of the tongue. It heals fast, but swells for the first week: soft food and a longer bar to begin with.",
      },
      navel: {
        name: "Navel",
        healing: "6–12 months",
        text: "Through the upper rim of the navel. Slow to heal, because clothes and movement rub it: loose waistbands help.",
      },
      nipple: {
        name: "Nipple",
        healing: "6–12 months",
        text: "A bar through the nipple, on one side or both. A sharp, brief pain, and a long, calm healing if it is left alone.",
      },
      dermal: {
        name: "Dermal",
        healing: "1–3 months",
        text: "A single point: an anchor sits under the skin and a top screws onto it. It can go almost anywhere flat, such as the collarbone, the chest or the cheekbone.",
      },
      surface: {
        name: "Surface piercing",
        healing: "6–12 months",
        text: "A flat bar under the skin with two ends showing, on the collarbone, the nape or the hip. The body can push it out in time, so the spot is chosen with care.",
      },
    },
    ctaTitleLine1: "Ready for a",
    ctaTitleLine2: "new piercing?",
    ctaText: "Prices are on the piercing page and include standard titanium jewelry.",
  },
  /** The studio's 360° tour (app/[lang]/tour). `scenes` names the rooms of lib/tour.ts, by id. */
  tour: {
    metaTitle: "Virtual Tour of the Studio — 360°",
    metaDescription: "Look around Myst Tattoo Studio in Tbilisi in 360° before you visit.",
    eyebrow: "Myst / Tour",
    title: "Studio tour",
    subtitle: "In 360°",
    lead: "Look around Myst before you visit: drag to turn, as if you were standing in the room.",
    viewerAria: "A 360° view of the studio: drag to look around",
    hint: "Drag to look around",
    scenesAria: "Rooms",
    scenes: { centre: "Centre of the room", door: "By the door" } as Record<string, string>,
    /** Shown under the viewer while lib/tour.ts lists no photos of the studio itself. */
    demoNote: "This is a demo panorama: the studio's own 360° photos will take its place.",
    /** written on the demo panorama: ahead, to the right, behind, to the left */
    demoLabels: ["Front", "Right", "Back", "Left"],
    noWebgl: "Your browser could not draw the 360° view.",
    ctaTitleLine1: "Like what",
    ctaTitleLine2: "you see?",
    ctaText: "Come by, or book a time and we will be ready for you.",
  },
  blog: {
    metaTitle: "Tattoo & Piercing Aftercare Blog",
    metaDescription:
      "Tattoo aftercare, piercing healing, style guides and studio news from Myst Tattoo Studio in Tbilisi — practical advice from the people who do the work.",
    eyebrow: "Myst / Blog",
    title: "Blog",
    subtitle: "Need to Know",
    lead: "Essential information you should know about tattoos and piercings.",
    filterAria: "Filter by topic",
    all: "All",
    /** over the newest article, shown large above the rest */
    latest: "Latest",
    /** {minutes} is a whole number */
    readTime: "{minutes} min read",
    readArticle: "Read article",
    read: "Read",
    openArticle: "Open article",
    countOne: "Showing 1 article",
    countMany: "Showing {count} articles",
    articlesAria: "Articles",
    emptyTitle: "Articles coming soon",
    emptyText: "We're writing the first ones. Check back shortly.",
    /** One article's own page. */
    article: {
      back: "All articles",
    },
    ctaTitleLine1: "Have a",
    ctaTitleLine2: "question?",
    ctaText: "Didn't find the answer here? Write to us and we'll help.",
    cta: "Contact Us",
  },
  /** The tattoo course's page. Its title, text and photos come from the admin panel. */
  course: {
    /** the page's heading while no course has been posted */
    title: "Tattoo Course",
    metaTitle: "Tattoo Course in Tbilisi for Beginners",
    metaDescription:
      "Learn tattooing in Tbilisi: a tattoo course for beginners at Myst Tattoo Studio. See what the course covers and how it runs, then sign up on WhatsApp.",
    eyebrow: "Myst / Course",
    /** before the date the course was posted: "Posted: 23 November 2026" */
    published: "Posted",
    about: "About the course",
    photosAria: "Course photos",
    /** read out for a photo; {number} counts from 1 */
    photoAria: "Course photo {number}",
    emptyTitle: "Course coming soon",
    emptyText: "We're preparing the next tattoo course. Write to us and we'll tell you when sign-up opens.",
    emptyCta: "Contact Us",
    /** The sign-up card: a short form that opens a ready-made WhatsApp message. */
    signup: {
      aria: "Course sign-up",
      label: "Sign-up & questions",
      titleLine1: "Join the",
      titleLine2: "course",
      text: "Fill in the form and a ready-made WhatsApp message opens. We'll reply and agree the details.",
      name: "Your name",
      note: "Question",
      optional: "(optional)",
      notePlaceholder: "e.g. when does the next group start?",
      submit: "Send on WhatsApp",
      instagramDm: "Instagram DM",
      /** Lines of the pre-filled WhatsApp message; {placeholders} are filled in. */
      message: {
        greeting: "Hi Myst! I'd like to join the tattoo course: {course}.",
        name: "Name: {name}",
        note: "Question: {note}",
      },
    },
  },
  /** The "About us" page. Its sections (photo, title, text) come from the admin panel. */
  about: {
    metaTitle: "About Our Tattoo Studio in Tbilisi",
    metaDescription:
      "Myst Tattoo Studio in Tbilisi: who we are, how we work and what to expect when you come in for a tattoo or a piercing. Find us at 23 Akaki Shanidze St.",
    eyebrow: "Myst / About",
    title: "About Us",
    subtitle: "Our Story",
    lead:
      "You'll find Myst Tattoo Studio in Tbilisi at 23 Akaki Shanidze St, where tattoos and piercing share one space. Every tattoo starts with your idea and a conversation with the artist who will draw it. Open every day, 12:00–21:00.",
    sectionsAria: "About the studio",
    /** read out for a section's photo; {number} counts from 1 */
    photoAria: "Studio photo {number}",
    /** Shown while no sections have been added in the admin panel. */
    emptyTitle: "Our story is coming soon",
    emptyText: "We're putting this page together. Check back shortly.",
  },
  /** The privacy policy's page. Its text comes from the admin panel, or is the standard one in lib/privacy.ts. */
  privacy: {
    metaTitle: "Privacy Policy",
    metaDescription:
      "How the Myst Tattoo Studio website handles your data: Google Analytics, the Google map, the reviews it shows from Google Maps and the booking form that opens WhatsApp.",
    eyebrow: "Myst / Privacy",
    title: "Privacy Policy",
    /** before the date the text was last saved: "Last updated: 24 November 2026" */
    updated: "Last updated",
    /** over the list of the text's sections */
    contents: "On this page",
    contactTitle: "A question about your data?",
    whatsapp: "WhatsApp",
    instagramDm: "Instagram DM",
  },
  footer: {
    city: "Tbilisi, Georgia",
    /** under the address; {hours} is filled in from lib/site.ts */
    hours: "Open daily {hours}",
    /** the phone link's name for screen readers; {phone} is the number */
    phoneAria: "Call the studio: {phone}",
    follow: "Follow us",
    question: "Have a question?",
    contact: "Contact us",
    privacy: "Privacy Policy",
    /** asks again whether Google Analytics may run (components/Analytics.tsx) */
    cookieSettings: "Cookie settings",
    rights: "All rights reserved.",
  },
  /** the banner that asks whether Google Analytics may run */
  consent: {
    aria: "Cookies",
    text: "We would like to use Google Analytics cookies to see how visitors use the site, so we can make it better. They are set only if you allow them.",
    privacy: "Privacy Policy",
    accept: "Allow",
    decline: "Decline",
  },
  notFound: {
    title: "Page not found",
    text: "This part of the site is still being inked. Head back home or send us your idea.",
    home: "Back home",
    idea: "Tell us your idea",
  },
};

export type Dictionary = typeof en;
