import { Router } from "express";
import * as aboutSections from "../controllers/aboutSections.js";
import * as artists from "../controllers/artists.js";
import * as auth from "../controllers/auth.js";
import * as blogPosts from "../controllers/blogPosts.js";
import * as blogTopics from "../controllers/blogTopics.js";
import * as course from "../controllers/course.js";
import * as faqs from "../controllers/faqs.js";
import * as painZones from "../controllers/painZones.js";
import * as piercings from "../controllers/piercings.js";
import * as piercingZones from "../controllers/piercingZones.js";
import * as privacy from "../controllers/privacy.js";
import * as stats from "../controllers/stats.js";
import * as studio from "../controllers/studio.js";
import * as styles from "../controllers/styles.js";
import * as tattoos from "../controllers/tattoos.js";
import { limitLogins, requireAdmin } from "../middleware/auth.js";
import { photoUpload } from "../middleware/upload.js";

/**
 * Every API route. Reading is open to everyone (the site shows this data);
 * anything that changes data needs an admin session.
 */
const api = Router();

// every sign-in try is counted first (limitLogins), and only then is its password looked at
api.post("/auth/login", limitLogins, auth.login);
api.post("/auth/logout", auth.logout);
api.get("/auth/me", auth.me);
api.post("/auth/password", requireAdmin, limitLogins, auth.changePassword);

api.get("/styles", styles.listStyles);
api.post("/styles", requireAdmin, styles.createStyle);
api.patch("/styles/:id", requireAdmin, styles.updateStyle);
api.delete("/styles/:id", requireAdmin, styles.deleteStyle);

// `:key` is an artist's id or the slug from their profile's address
api.get("/artists", artists.listArtists);
api.put("/artists/order", requireAdmin, artists.orderArtists);
api.get("/artists/:key", artists.getArtist);
api.post("/artists", requireAdmin, photoUpload, artists.createArtist);
api.patch("/artists/:key", requireAdmin, photoUpload, artists.updateArtist);
api.delete("/artists/:key", requireAdmin, artists.deleteArtist);

api.get("/tattoos", tattoos.listTattoos);
api.get("/tattoos/filters", tattoos.tattooFilters);
api.post("/tattoos", requireAdmin, photoUpload, tattoos.createTattoo);
api.put("/tattoos/order", requireAdmin, tattoos.orderTattoos);
api.patch("/tattoos/:id", requireAdmin, photoUpload, tattoos.updateTattoo);
api.delete("/tattoos/:id", requireAdmin, tattoos.deleteTattoo);

// the piercing price list: zones, and the places (with prices) inside each
api.get("/piercing/zones", piercingZones.listZones);
api.post("/piercing/zones", requireAdmin, piercingZones.createZone);
api.patch("/piercing/zones/:id", requireAdmin, piercingZones.updateZone);
api.delete("/piercing/zones/:id", requireAdmin, piercingZones.deleteZone);
api.post("/piercing/zones/:id/places", requireAdmin, piercingZones.createPlace);
api.patch("/piercing/places/:id", requireAdmin, piercingZones.updatePlace);
api.delete("/piercing/places/:id", requireAdmin, piercingZones.deletePlace);

// photos of piercings done at the studio
api.get("/piercings", piercings.listPiercings);
api.get("/piercings/filters", piercings.piercingFilters);
api.post("/piercings", requireAdmin, photoUpload, piercings.createPiercing);
api.put("/piercings/order", requireAdmin, piercings.orderPiercings);
api.patch("/piercings/:id", requireAdmin, photoUpload, piercings.updatePiercing);
api.delete("/piercings/:id", requireAdmin, piercings.deletePiercing);

// the tattoo pain map's zones, where the admin panel changed them; `:key` is a zone's name in the figure
api.get("/pain-zones", painZones.listPainZones);
api.put("/pain-zones/:key", requireAdmin, painZones.savePainZone);
api.delete("/pain-zones/:key", requireAdmin, painZones.resetPainZone);

// the blog: topics, and the articles filed under them.
// `:key` is an article's id or the slug from its address
api.get("/blog/topics", blogTopics.listTopics);
api.post("/blog/topics", requireAdmin, blogTopics.createTopic);
api.patch("/blog/topics/:id", requireAdmin, blogTopics.updateTopic);
api.delete("/blog/topics/:id", requireAdmin, blogTopics.deleteTopic);
api.get("/blog/posts", blogPosts.listPosts);
api.get("/blog/posts/:key", blogPosts.getPost);
api.post("/blog/posts", requireAdmin, photoUpload, blogPosts.createPost);
api.patch("/blog/posts/:key", requireAdmin, photoUpload, blogPosts.updatePost);
api.delete("/blog/posts/:key", requireAdmin, blogPosts.deletePost);

// the tattoo course: one record at most, shown on the site's /course page.
// Its title and text are saved as JSON; its photos are added one at a time.
api.get("/course", course.getCourse);
api.put("/course", requireAdmin, course.saveCourse);
api.post("/course/photos", requireAdmin, photoUpload, course.addPhoto);
api.delete("/course", requireAdmin, course.deleteCourse);

// the figures the home page shows about the studio ("700+ reviews on Google"),
// four at most, in the order the admin panel gives them
api.get("/stats", stats.listStats);
api.post("/stats", requireAdmin, stats.createStat);
api.put("/stats/order", requireAdmin, stats.orderStats);
api.patch("/stats/:id", requireAdmin, stats.updateStat);
api.delete("/stats/:id", requireAdmin, stats.deleteStat);

// the home page's frequently asked questions, in the order the admin panel gives them
api.get("/faqs", faqs.listFaqs);
api.post("/faqs", requireAdmin, faqs.createFaq);
api.put("/faqs/order", requireAdmin, faqs.orderFaqs);
api.patch("/faqs/:id", requireAdmin, faqs.updateFaq);
api.delete("/faqs/:id", requireAdmin, faqs.deleteFaq);

// the /about page's sections (a photo, an optional title and a text each), in
// the order the admin panel gives them
api.get("/about/sections", aboutSections.listSections);
api.post("/about/sections", requireAdmin, photoUpload, aboutSections.createSection);
api.put("/about/sections/order", requireAdmin, aboutSections.orderSections);
api.patch("/about/sections/:id", requireAdmin, photoUpload, aboutSections.updateSection);
api.delete("/about/sections/:id", requireAdmin, aboutSections.deleteSection);

// the privacy policy's text, shown on the site's /privacy page: one record at
// most. While there is none the page shows the standard text the site carries.
api.get("/privacy", privacy.getPrivacy);
api.put("/privacy", requireAdmin, privacy.savePrivacy);
api.delete("/privacy", requireAdmin, privacy.deletePrivacy);

// the studio's phone number: the one the WhatsApp buttons and forms open, the
// footer shows and search engines are told. While none is saved the site uses
// the number it carries.
api.get("/studio", studio.getStudio);
api.put("/studio", requireAdmin, studio.saveStudio);

export default api;
