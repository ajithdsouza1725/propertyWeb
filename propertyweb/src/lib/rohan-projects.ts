/**
 * Rohan Corporation project portfolio — names, locations and status from the
 * company's own website data (AJITH/Rohan-web/src/data/Projects.jsx).
 * Only facts confirmed there are listed. Images are official renders in /public/rohan;
 * add more as renders arrive (images: ["/rohan/<file>.jpg"]).
 */
export type RohanProject = {
  slug: string;
  name: string;
  location: string;
  status: "Ongoing" | "Upcoming" | "Completed";
  images: string[];
};

export const ROHAN_PROJECTS: RohanProject[] = [
  { slug: "rohan-city", name: "Rohan City", location: "Bejai Main Road", status: "Ongoing", images: ["/rohan/rohan-city-night.jpg", "/rohan/rohan-city-street.jpg"] },
  { slug: "rohan-square", name: "Rohan Square", location: "Capitanio", status: "Ongoing", images: [] },
  { slug: "rohan-mirage", name: "Rohan Mirage", location: "Baithurli", status: "Ongoing", images: [] },
  { slug: "rohan-nest", name: "Rohan Nest", location: "Attavar, Babugudda", status: "Ongoing", images: [] },
  { slug: "rohan-ethos", name: "Rohan Ethos", location: "Kankanady", status: "Ongoing", images: [] },
  { slug: "rohan-court", name: "Rohan Court", location: "Shivbagh", status: "Ongoing", images: [] },
  { slug: "rohan-suites", name: "Rohan Suites", location: "Balmatta", status: "Ongoing", images: [] },
  { slug: "rohan-crown", name: "Rohan Crown", location: "Kalakunja", status: "Ongoing", images: [] },
  { slug: "rohan-garden", name: "Rohan Garden", location: "Shivbagh, Kadri", status: "Ongoing", images: [] },
  { slug: "rohan-legacy", name: "Rohan Legacy", location: "Bejai, Pumpwell", status: "Ongoing", images: [] },
  { slug: "rohan-tower", name: "Rohan Tower", location: "Alape, Padil", status: "Upcoming", images: [] },
  { slug: "rohan-sea-view", name: "Rohan Sea View", location: "Mannagudda", status: "Upcoming", images: [] },
  { slug: "rohan-heights", name: "Rohan Heights", location: "Yeyyadi", status: "Upcoming", images: [] },
  { slug: "rohan-heaven", name: "Rohan Heaven", location: "Padil", status: "Upcoming", images: [] },
  { slug: "rohan-marina-one", name: "Rohan Marina One", location: "NITK, Surathkal", status: "Upcoming", images: ["/rohan/marina-one-beach.jpg", "/rohan/marina-one-night.jpg"] },
  { slug: "rohan-casabella", name: "Rohan Casabella", location: "Yeyyadi", status: "Upcoming", images: [] },
  { slug: "rohan-mall", name: "Rohan Mall", location: "Bikarnakatte", status: "Upcoming", images: [] },
  { slug: "rohan-park", name: "Rohan Park", location: "Kotekar", status: "Upcoming", images: [] },
  { slug: "rohan-retreat", name: "Rohan Retreat", location: "Valencia", status: "Upcoming", images: [] },
  { slug: "high-crest", name: "High Crest", location: "Kadri Kambala", status: "Completed", images: [] },
  { slug: "zorion", name: "Zorion", location: "Jeppinamogaru", status: "Completed", images: [] },
  { slug: "victoria", name: "Victoria", location: "Yeyyadi", status: "Completed", images: [] },
  { slug: "primero", name: "Primero", location: "Padil", status: "Completed", images: [] },
  { slug: "ventura", name: "Ventura", location: "Bejai Main Road", status: "Completed", images: [] },
  { slug: "micasa", name: "Micasa", location: "Bejai Main Road", status: "Completed", images: [] },
];

export const ROHAN_SHOWCASE = ROHAN_PROJECTS.filter((p) => p.images.length > 0);
