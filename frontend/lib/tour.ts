/**
 * The rooms of the studio's 360° tour (app/[lang]/tour), in the order their
 * buttons stand.
 *
 * To add a room: put its 360° photo in `public/tour/` (an equirectangular
 * picture, twice as wide as it is tall, as a 360° camera or a phone's
 * "photo sphere" saves it; 4096 x 2048 is plenty), list it here, and give it
 * a name in both dictionaries (`tour.scenes`, under the same id):
 *
 *   { id: "hall", image: "/tour/hall.jpg" },
 *
 * A scene marked `test` is a drawn stand-in, not the studio: the two below are
 * one made-up room seen from two spots, there to try the page with. Delete
 * them (and their pictures) when the studio's own photos go in.
 */
export const tourScenes: { id: string; image: string; test?: boolean }[] = [
  { id: "centre", image: "/tour/room-centre.jpg", test: true },
  { id: "door", image: "/tour/room-door.jpg", test: true },
];

/**
 * Whether the tour shows the studio itself. Until it does the page says that
 * what it shows is a demo, and stays out of the sitemap, the home page and
 * search engines.
 */
export const tourPublished = tourScenes.some((scene) => !scene.test);
