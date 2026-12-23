import type { Localized } from "./types";

/**
 * The privacy policy: the standard text the site carries, and how a policy's
 * text becomes headings and paragraphs.
 *
 * The /privacy page shows the text saved in the admin panel's "პოლიტიკა" tab
 * (see `getPrivacy` in api.ts). Until one is saved there, and whenever the
 * saved one is deleted, it shows the standard text below; the panel's form
 * opens filled in with it.
 *
 * How the text is written: an empty line starts a new paragraph, and a line
 * that begins with "#" is a section's heading. Addresses that begin with
 * http:// or https:// become links.
 */

/** What the standard text says is what the site does: change one with the other. */
export const standardPolicy: Localized = {
  en: `This page explains what happens to your data when you visit the website of Myst Tattoo Studio. In short: the site has no accounts and no advertising. It counts visits with Google Analytics only if you allow it, and only then sets cookies for that. Two parts of the home page, the map and the reviews, also come from Google. All of this is described below.

# Visit statistics (Google Analytics)

If you allow it in the banner at the bottom of the screen, the site uses Google Analytics to count visits: which pages are opened, how long they stay open, where visitors come from (a search, a link, Instagram), the country and city, and the type of device, browser and screen. For this Google sets cookies in your browser (their names begin with "_ga") and keeps them for up to two years. We see only these totals, never who you are. Nothing is used for advertising. Part of this counting is set up through Google Tag Manager, which is loaded with it.

If you decline, or do not answer, neither Google Analytics nor Google Tag Manager is loaded, and they set no cookies. You can change your choice at any time with "Cookie settings" at the bottom of every page; when you withdraw your consent, the cookies are deleted.

Google handles this data under its own rules: see the Google Privacy Policy (https://policies.google.com/privacy) and how Google uses data from sites that use its services (https://policies.google.com/technologies/partner-sites). Google may process it on servers outside Georgia.

# The map (Google Maps)

The home page shows a map with the studio's location. The map is provided by Google Maps and is loaded only when you scroll close to it. From that moment your browser connects directly to Google's servers, and Google receives technical data such as your IP address, the type of your browser and device, and the language of the page. Google may also keep data in your browser to make the map work. We do not receive or keep any of this.

Google handles this data under its own rules: see the Google Privacy Policy (https://policies.google.com/privacy) and the Google Maps terms of use (https://maps.google.com/help/terms_maps/). The buttons "Get directions" and "Open in Google Maps" take you to Google Maps itself.

# Reviews from Google Maps

Beside and under the map we show the studio's rating and some of the reviews that guests have published on Google Maps. A review appears as its author published it: the name, the profile picture, the stars, the text and roughly when it was written, with a link to the same review on Google Maps. Google chooses which reviews are shown; we do not change them.

Our server asks Google for the reviews a few times a day and keeps them only briefly, so that the page opens quickly. The authors' profile pictures are loaded by your browser straight from Google's servers.

If a review is yours and you want to change or delete it, you can do so in your Google account; the change shows on this site within a day. You can also write to us and we will help.

# Booking and messages

The booking form and the course sign-up form send nothing to our website. What you fill in (your name, the service, your idea, the days you prefer) is put into a ready-made WhatsApp message, which you send yourself from your own WhatsApp. From there on the conversation takes place in WhatsApp, or in Instagram if you write to us there, and those services' own privacy policies apply. We use what you write only to answer you and to arrange your visit.

# Hosting

Like every website, ours is delivered to you by a hosting provider. It keeps technical records for a short time (IP address, time, the page requested) so that the site works and stays secure.

# Your rights and contact

You can ask us what data of yours we hold, and ask us to correct or delete it. Write to us on WhatsApp or Instagram: the buttons are under this text.

# Changes

If this policy changes, the new text is published on this page.`,

  ka: `ამ გვერდზე წერია, რა ხდება შენს მონაცემებთან, როცა Myst Tattoo Studio-ს ვებსაიტს სტუმრობ. მოკლედ: საიტზე რეგისტრაცია და რეკლამა არ არის. ვიზიტებს Google Analytics-ით მხოლოდ შენი თანხმობით ვითვლით და მხოლოდ მაშინ ინახება ამისთვის ქუქი-ფაილები (cookies). მთავარი გვერდის ორი ნაწილი, რუკა და შეფასებები, ასევე Google-ისგან მოდის. ყველაფერი ეს ქვემოთ წერია.

# ვიზიტების სტატისტიკა (Google Analytics)

თუ ეკრანის ქვედა ნაწილში გამოჩენილ ბანერში თანხმობას მოგვცემ, საიტი ვიზიტების დასათვლელად Google Analytics-ს იყენებს: რომელი გვერდები იხსნება, რამდენ ხანს რჩება ღია, საიდან მოდიან სტუმრები (ძიებიდან, ბმულიდან, Instagram-იდან), ქვეყანა და ქალაქი, მოწყობილობის, ბრაუზერისა და ეკრანის ტიპი. ამისთვის Google შენს ბრაუზერში ქუქი-ფაილებს ინახავს (მათი სახელები „_ga“-თი იწყება) ორ წლამდე ვადით. ჩვენ მხოლოდ ამ ჯამურ მონაცემებს ვხედავთ და არასდროს ვიცით, ვინ ხარ. რეკლამისთვის არაფერს ვიყენებთ. ამ სტატისტიკის ნაწილი Google Tag Manager-ით იმართება, რომელიც მასთან ერთად იტვირთება.

თუ უარს იტყვი ან არ უპასუხებ, არც Google Analytics იტვირთება და არც Google Tag Manager, და ქუქი-ფაილებს არ ინახავენ. არჩევანის შეცვლა ნებისმიერ დროს შეგიძლია ყველა გვერდის ბოლოში არსებული ღილაკით „ქუქი-ფაილების პარამეტრები“; თანხმობის გაუქმებისას ქუქი-ფაილები იშლება.

ამ მონაცემებს Google თავისი წესებით ამუშავებს: იხილე Google-ის კონფიდენციალურობის პოლიტიკა (https://policies.google.com/privacy) და როგორ იყენებს Google იმ საიტების მონაცემებს, რომლებიც მის სერვისებს იყენებენ (https://policies.google.com/technologies/partner-sites). Google-მა ისინი შეიძლება საქართველოს ფარგლებს გარეთ არსებულ სერვერებზე დაამუშაოს.

# რუკა (Google Maps)

მთავარ გვერდზე ჩანს რუკა, რომელზეც სტუდიის მდებარეობაა მონიშნული. რუკას Google Maps გვაწვდის და ის მხოლოდ მაშინ იტვირთება, როცა გვერდს მის სიახლოვეს ჩამოსქროლავ. ამ დროიდან შენი ბრაუზერი პირდაპირ Google-ის სერვერებს უკავშირდება და Google იღებს ტექნიკურ მონაცემებს: IP მისამართს, ბრაუზერისა და მოწყობილობის ტიპს, გვერდის ენას. რუკის სამუშაოდ Google-მა შეიძლება შენს ბრაუზერში მონაცემებიც შეინახოს. ჩვენ ამ მონაცემებს არ ვიღებთ და არ ვინახავთ.

ამ მონაცემებს Google თავისი წესებით ამუშავებს: იხილე Google-ის კონფიდენციალურობის პოლიტიკა (https://policies.google.com/privacy) და Google Maps-ის გამოყენების პირობები (https://maps.google.com/help/terms_maps/). ღილაკებს „მარშრუტის ნახვა“ და „გახსენი Google Maps-ში“ პირდაპირ Google Maps-ზე გადაჰყავხარ.

# შეფასებები Google Maps-იდან

რუკის გვერდით და მის ქვემოთ ვაჩვენებთ სტუდიის რეიტინგს და იმ შეფასებების ნაწილს, რომლებიც სტუმრებმა Google Maps-ზე გამოაქვეყნეს. შეფასება ისე ჩანს, როგორც ავტორმა გამოაქვეყნა: სახელი, პროფილის ფოტო, ვარსკვლავები, ტექსტი და დაახლოებით როდის დაიწერა, Google Maps-ზე იმავე შეფასების ბმულით. რომელი შეფასებები გამოჩნდეს, Google ირჩევს; ჩვენ მათ არ ვცვლით.

შეფასებებს ჩვენი სერვერი Google-ისგან დღეში რამდენჯერმე იღებს და მხოლოდ მცირე ხნით ინახავს, რომ გვერდი სწრაფად გაიხსნას. ავტორების პროფილის ფოტოებს შენი ბრაუზერი პირდაპირ Google-ის სერვერებიდან ტვირთავს.

თუ შეფასება შენია და მისი შეცვლა ან წაშლა გინდა, ეს შენი Google ანგარიშიდან კეთდება; ცვლილება ამ საიტზე ერთ დღეში აისახება. შეგიძლია ჩვენც მოგვწერო და დაგეხმარებით.

# ჯავშანი და შეტყობინებები

ჯავშნის და კურსზე ჩაწერის ფორმები ჩვენს საიტს არაფერს უგზავნის. რასაც შეავსებ (სახელი, სერვისი, იდეა, სასურველი დღეები), მზა WhatsApp შეტყობინებაში ჩაიწერება, რომელსაც შენივე WhatsApp-იდან თავად აგზავნი. ამის შემდეგ მიმოწერა WhatsApp-ში გრძელდება, ან Instagram-ში, თუ იქ მოგვწერ, და მასზე ამ სერვისების საკუთარი კონფიდენციალურობის პოლიტიკა ვრცელდება. რასაც მოგვწერ, მხოლოდ იმისთვის ვიყენებთ, რომ გიპასუხოთ და ვიზიტი შევათანხმოთ.

# ჰოსტინგი

როგორც ყველა ვებსაიტს, ჩვენსასაც ჰოსტინგის პროვაიდერი აწვდის სტუმარს. ის მცირე ხნით ინახავს ტექნიკურ ჩანაწერებს (IP მისამართი, დრო, მოთხოვნილი გვერდი), რომ საიტმა იმუშაოს და დაცული იყოს.

# შენი უფლებები და კონტაქტი

შეგიძლია გვკითხო, შენი რა მონაცემები გვაქვს, და მოითხოვო მათი გასწორება ან წაშლა. მოგვწერე WhatsApp-ზე ან Instagram-ზე: ღილაკები ამ ტექსტის ქვემოთაა.

# ცვლილებები

თუ ეს პოლიტიკა შეიცვლება, ახალი ტექსტი ამავე გვერდზე გამოქვეყნდება.`,
};

/** A piece of the policy's text: a section's heading, or a paragraph. */
export type PolicyBlock =
  | { kind: "heading"; text: string; /** what a link to the section ends in: "#section-2" */ id: string }
  | { kind: "text"; text: string };

/**
 * The text as headings and paragraphs, in order. A line that begins with "#"
 * is a heading by itself, wherever it stands; the lines between headings and
 * empty lines make up a paragraph.
 */
export function policyBlocks(text: string): PolicyBlock[] {
  const blocks: PolicyBlock[] = [];
  let lines: string[] = [];
  let headings = 0;

  const closeParagraph = () => {
    if (lines.length > 0) blocks.push({ kind: "text", text: lines.join("\n") });
    lines = [];
  };

  for (const raw of text.split(/\r\n?|\n/)) {
    const line = raw.trim();
    const heading = /^#+\s*(.*)$/.exec(line);
    if (heading) {
      closeParagraph();
      // a "#" with nothing after it is no heading: it is left out
      if (heading[1]) blocks.push({ kind: "heading", text: heading[1], id: `section-${++headings}` });
    } else if (line === "") {
      closeParagraph();
    } else {
      lines.push(line);
    }
  }
  closeParagraph();
  return blocks;
}

/** A stretch of a paragraph: plain words, or an address to link. */
export type PolicyPart = { text: string; href?: string };

/**
 * A paragraph with its web addresses set apart. The full stop, comma or
 * bracket that closes the sentence after an address is not part of it.
 */
export function policyParts(text: string): PolicyPart[] {
  const parts: PolicyPart[] = [];
  let from = 0;
  for (const match of text.matchAll(/https?:\/\/[^\s<>"„“”«»]+/g)) {
    const href = match[0].replace(/[.,;:!?)\]]+$/, "");
    const at = match.index;
    if (at > from) parts.push({ text: text.slice(from, at) });
    // shown without the "https://" every address begins with
    parts.push({ text: href.replace(/^https?:\/\//, "").replace(/\/$/, ""), href });
    from = at + href.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}
