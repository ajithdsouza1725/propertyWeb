/**
 * SAMPLE project details for development and demos only: configurations, prices, sizes,
 * possession dates, amenities and stock photos (Unsplash) are placeholders, NOT company facts.
 * Real facts (name, location, status, official renders) stay in rohan-projects.ts.
 * Replace each entry with confirmed details before launch, or delete this file to hide them.
 */
export type ProjectSample = {
  photos: string[];
  configurations: string[];
  sizes: string;
  priceFrom: number;
  floors: number;
  units: number;
  possession: string;
  highlights: string[];
  amenities: string[];
  about: string;
  /** Developer of the project. Omitted = DEFAULT_BUILDER. Set it per entry for projects by other developers. */
  builder?: string;
};

export const PROJECT_SAMPLES: Record<string, ProjectSample> = {
  "rohan-city": {
    "photos": [],
    "configurations": [
      "2 BHK",
      "3 BHK"
    ],
    "sizes": "1,150 – 1,680 sq ft",
    "priceFrom": 6800000,
    "floors": 14,
    "units": 112,
    "possession": "June 2028",
    "highlights": [
      "Rainwater harvesting and solar-assisted common lighting",
      "Earthquake-resistant RCC frame structure",
      "Covered car parking for every home",
      "Gated entry with CCTV and 24x7 security"
    ],
    "amenities": [
      "Indoor games",
      "Rainwater harvesting",
      "Children's play area",
      "Gym",
      "Rooftop garden",
      "Visitor parking",
      "Covered parking",
      "Swimming pool"
    ],
    "about": "Rohan City is a residential development by Rohan Corporation at Bejai Main Road, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-square": {
    "photos": [
      "/projects/rohan-square-1.jpg",
      "/projects/rohan-square-2.jpg",
      "/projects/rohan-square-3.jpg",
      "/projects/rohan-square-4.jpg"
    ],
    "configurations": [
      "2 BHK",
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,240 – 2,450 sq ft",
    "priceFrom": 7800000,
    "floors": 16,
    "units": 128,
    "possession": "March 2028",
    "highlights": [
      "High-speed lifts with generator backup",
      "Rainwater harvesting and solar-assisted common lighting",
      "Rooftop garden and party deck",
      "Covered car parking for every home"
    ],
    "amenities": [
      "Indoor games",
      "Children's play area",
      "Rainwater harvesting",
      "Swimming pool",
      "Gym",
      "Covered parking",
      "CCTV security",
      "Rooftop garden"
    ],
    "about": "Rohan Square is a residential development by Rohan Corporation at Capitanio, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-mirage": {
    "photos": [
      "/projects/rohan-mirage-1.jpg",
      "/projects/rohan-mirage-2.jpg",
      "/projects/rohan-mirage-3.jpg",
      "/projects/rohan-mirage-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,750 – 2,900 sq ft",
    "priceFrom": 12800000,
    "floors": 9,
    "units": 72,
    "possession": "December 2027",
    "highlights": [
      "Rooftop garden and party deck",
      "Rainwater harvesting and solar-assisted common lighting",
      "Covered car parking for every home",
      "Earthquake-resistant RCC frame structure"
    ],
    "amenities": [
      "Covered parking",
      "Clubhouse",
      "Lift",
      "Rooftop garden",
      "Swimming pool",
      "Power backup",
      "Visitor parking",
      "Indoor games"
    ],
    "about": "Rohan Mirage is a residential development by Rohan Corporation at Baithurli, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-nest": {
    "photos": [
      "/projects/rohan-nest-1.jpg",
      "/projects/rohan-nest-2.jpg",
      "/projects/rohan-nest-3.jpg",
      "/projects/rohan-nest-4.jpg"
    ],
    "configurations": [
      "1 BHK",
      "2 BHK"
    ],
    "sizes": "640 – 1,120 sq ft",
    "priceFrom": 4500000,
    "floors": 18,
    "units": 108,
    "possession": "June 2028",
    "highlights": [
      "Earthquake-resistant RCC frame structure",
      "Rooftop garden and party deck",
      "Vastu-compliant layouts with cross ventilation",
      "High-speed lifts with generator backup"
    ],
    "amenities": [
      "Clubhouse",
      "Covered parking",
      "Lift",
      "Swimming pool",
      "Gym",
      "Rainwater harvesting",
      "Indoor games",
      "Visitor parking"
    ],
    "about": "Rohan Nest is a residential development by Rohan Corporation at Attavar, Babugudda, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-ethos": {
    "photos": [
      "/projects/rohan-ethos-1.jpg",
      "/projects/rohan-ethos-2.jpg",
      "/projects/rohan-ethos-3.jpg",
      "/projects/rohan-ethos-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK Duplex"
    ],
    "sizes": "1,900 – 3,400 sq ft",
    "priceFrom": 16500000,
    "floors": 7,
    "units": 42,
    "possession": "June 2028",
    "highlights": [
      "Walking distance to schools, hospitals and daily shopping",
      "High-speed lifts with generator backup",
      "Rooftop garden and party deck",
      "Gated entry with CCTV and 24x7 security"
    ],
    "amenities": [
      "Clubhouse",
      "Visitor parking",
      "Swimming pool",
      "Rooftop garden",
      "CCTV security",
      "Power backup",
      "Indoor games",
      "Covered parking"
    ],
    "about": "Rohan Ethos is a residential development by Rohan Corporation at Kankanady, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-court": {
    "photos": [
      "/projects/rohan-court-1.jpg",
      "/projects/rohan-court-2.jpg",
      "/projects/rohan-court-3.jpg",
      "/projects/rohan-court-4.jpg"
    ],
    "configurations": [
      "2 BHK",
      "3 BHK"
    ],
    "sizes": "1,150 – 1,680 sq ft",
    "priceFrom": 6500000,
    "floors": 7,
    "units": 56,
    "possession": "March 2028",
    "highlights": [
      "Covered car parking for every home",
      "Vastu-compliant layouts with cross ventilation",
      "Walking distance to schools, hospitals and daily shopping",
      "High-speed lifts with generator backup"
    ],
    "amenities": [
      "Power backup",
      "Swimming pool",
      "CCTV security",
      "Gym",
      "Children's play area",
      "Covered parking",
      "Visitor parking",
      "Indoor games"
    ],
    "about": "Rohan Court is a residential development by Rohan Corporation at Shivbagh, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-suites": {
    "photos": [
      "/projects/rohan-suites-1.jpg",
      "/projects/rohan-suites-2.jpg",
      "/projects/rohan-suites-3.jpg",
      "/projects/rohan-suites-4.jpg"
    ],
    "configurations": [
      "2 BHK",
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,240 – 2,450 sq ft",
    "priceFrom": 8100000,
    "floors": 7,
    "units": 28,
    "possession": "June 2028",
    "highlights": [
      "Vastu-compliant layouts with cross ventilation",
      "Rooftop garden and party deck",
      "Covered car parking for every home",
      "Earthquake-resistant RCC frame structure"
    ],
    "amenities": [
      "Rooftop garden",
      "Covered parking",
      "Clubhouse",
      "Children's play area",
      "CCTV security",
      "Power backup",
      "Rainwater harvesting",
      "Swimming pool"
    ],
    "about": "Rohan Suites is a residential development by Rohan Corporation at Balmatta, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-crown": {
    "photos": [
      "/projects/rohan-crown-1.jpg",
      "/projects/rohan-crown-2.jpg",
      "/projects/rohan-crown-3.jpg",
      "/projects/rohan-crown-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,750 – 2,900 sq ft",
    "priceFrom": 12500000,
    "floors": 14,
    "units": 84,
    "possession": "December 2027",
    "highlights": [
      "Covered car parking for every home",
      "High-speed lifts with generator backup",
      "Gated entry with CCTV and 24x7 security",
      "Vastu-compliant layouts with cross ventilation"
    ],
    "amenities": [
      "Swimming pool",
      "Clubhouse",
      "Children's play area",
      "CCTV security",
      "Gym",
      "Visitor parking",
      "Rooftop garden",
      "Power backup"
    ],
    "about": "Rohan Crown is a residential development by Rohan Corporation at Kalakunja, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-garden": {
    "photos": [
      "/projects/rohan-garden-1.jpg",
      "/projects/rohan-garden-2.jpg",
      "/projects/rohan-garden-3.jpg",
      "/projects/rohan-garden-4.jpg"
    ],
    "configurations": [
      "1 BHK",
      "2 BHK"
    ],
    "sizes": "640 – 1,120 sq ft",
    "priceFrom": 4500000,
    "floors": 14,
    "units": 84,
    "possession": "December 2027",
    "highlights": [
      "Rooftop garden and party deck",
      "High-speed lifts with generator backup",
      "Vastu-compliant layouts with cross ventilation",
      "Rainwater harvesting and solar-assisted common lighting"
    ],
    "amenities": [
      "Gym",
      "Visitor parking",
      "Indoor games",
      "Clubhouse",
      "Covered parking",
      "Swimming pool",
      "Lift",
      "Children's play area"
    ],
    "about": "Rohan Garden is a residential development by Rohan Corporation at Shivbagh, Kadri, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-legacy": {
    "photos": [
      "/projects/rohan-legacy-1.jpg",
      "/projects/rohan-legacy-2.jpg",
      "/projects/rohan-legacy-3.jpg",
      "/projects/rohan-legacy-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK Duplex"
    ],
    "sizes": "1,900 – 3,400 sq ft",
    "priceFrom": 16500000,
    "floors": 12,
    "units": 96,
    "possession": "June 2028",
    "highlights": [
      "Gated entry with CCTV and 24x7 security",
      "High-speed lifts with generator backup",
      "Covered car parking for every home",
      "Earthquake-resistant RCC frame structure"
    ],
    "amenities": [
      "CCTV security",
      "Children's play area",
      "Indoor games",
      "Lift",
      "Clubhouse",
      "Visitor parking",
      "Covered parking",
      "Gym"
    ],
    "about": "Rohan Legacy is a residential development by Rohan Corporation at Bejai, Pumpwell, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-tower": {
    "photos": [
      "/projects/rohan-tower-1.jpg",
      "/projects/rohan-tower-2.jpg",
      "/projects/rohan-tower-3.jpg",
      "/projects/rohan-tower-4.jpg"
    ],
    "configurations": [
      "2 BHK",
      "3 BHK"
    ],
    "sizes": "1,150 – 1,680 sq ft",
    "priceFrom": 7100000,
    "floors": 18,
    "units": 72,
    "possession": "Launching soon",
    "highlights": [
      "Rainwater harvesting and solar-assisted common lighting",
      "Rooftop garden and party deck",
      "Gated entry with CCTV and 24x7 security",
      "High-speed lifts with generator backup"
    ],
    "amenities": [
      "Rainwater harvesting",
      "Gym",
      "CCTV security",
      "Swimming pool",
      "Indoor games",
      "Covered parking",
      "Visitor parking",
      "Lift"
    ],
    "about": "Rohan Tower is a residential development by Rohan Corporation at Alape, Padil, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-sea-view": {
    "photos": [
      "/projects/rohan-sea-view-1.jpg",
      "/projects/rohan-sea-view-2.jpg",
      "/projects/rohan-sea-view-3.jpg",
      "/projects/rohan-sea-view-4.jpg"
    ],
    "configurations": [
      "2 BHK",
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,240 – 2,450 sq ft",
    "priceFrom": 8400000,
    "floors": 12,
    "units": 48,
    "possession": "Launching soon",
    "highlights": [
      "High-speed lifts with generator backup",
      "Vastu-compliant layouts with cross ventilation",
      "Rainwater harvesting and solar-assisted common lighting",
      "Covered car parking for every home"
    ],
    "amenities": [
      "Rooftop garden",
      "Lift",
      "Covered parking",
      "Children's play area",
      "Gym",
      "Visitor parking",
      "CCTV security",
      "Clubhouse"
    ],
    "about": "Rohan Sea View is a residential development by Rohan Corporation at Mannagudda, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-heights": {
    "photos": [
      "/projects/rohan-heights-1.jpg",
      "/projects/rohan-heights-2.jpg",
      "/projects/rohan-heights-3.jpg",
      "/projects/rohan-heights-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,750 – 2,900 sq ft",
    "priceFrom": 13100000,
    "floors": 16,
    "units": 128,
    "possession": "Launching soon",
    "highlights": [
      "Earthquake-resistant RCC frame structure",
      "Vastu-compliant layouts with cross ventilation",
      "Gated entry with CCTV and 24x7 security",
      "Rooftop garden and party deck"
    ],
    "amenities": [
      "Visitor parking",
      "Swimming pool",
      "Gym",
      "Lift",
      "CCTV security",
      "Clubhouse",
      "Rainwater harvesting",
      "Indoor games"
    ],
    "about": "Rohan Heights is a residential development by Rohan Corporation at Yeyyadi, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-heaven": {
    "photos": [
      "/projects/rohan-heaven-1.jpg",
      "/projects/rohan-heaven-2.jpg",
      "/projects/rohan-heaven-3.jpg",
      "/projects/rohan-heaven-4.jpg"
    ],
    "configurations": [
      "1 BHK",
      "2 BHK"
    ],
    "sizes": "640 – 1,120 sq ft",
    "priceFrom": 4200000,
    "floors": 7,
    "units": 28,
    "possession": "Launching soon",
    "highlights": [
      "Vastu-compliant layouts with cross ventilation",
      "Walking distance to schools, hospitals and daily shopping",
      "Gated entry with CCTV and 24x7 security",
      "Earthquake-resistant RCC frame structure"
    ],
    "amenities": [
      "Rooftop garden",
      "Power backup",
      "Covered parking",
      "Children's play area",
      "Swimming pool",
      "Visitor parking",
      "Clubhouse",
      "Rainwater harvesting"
    ],
    "about": "Rohan Heaven is a residential development by Rohan Corporation at Padil, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-marina-one": {
    "photos": [],
    "configurations": [
      "3 BHK",
      "4 BHK Duplex"
    ],
    "sizes": "1,900 – 3,400 sq ft",
    "priceFrom": 16500000,
    "floors": 18,
    "units": 108,
    "possession": "Launching soon",
    "highlights": [
      "Earthquake-resistant RCC frame structure",
      "Rainwater harvesting and solar-assisted common lighting",
      "Walking distance to schools, hospitals and daily shopping",
      "Vastu-compliant layouts with cross ventilation"
    ],
    "amenities": [
      "Power backup",
      "Children's play area",
      "Gym",
      "Rainwater harvesting",
      "Rooftop garden",
      "Lift",
      "Indoor games",
      "Swimming pool"
    ],
    "about": "Rohan Marina One is a residential development by Rohan Corporation at NITK, Surathkal, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-casabella": {
    "photos": [
      "/projects/rohan-casabella-1.jpg",
      "/projects/rohan-casabella-2.jpg",
      "/projects/rohan-casabella-3.jpg",
      "/projects/rohan-casabella-4.jpg"
    ],
    "configurations": [
      "2 BHK",
      "3 BHK"
    ],
    "sizes": "1,150 – 1,680 sq ft",
    "priceFrom": 6500000,
    "floors": 18,
    "units": 144,
    "possession": "Launching soon",
    "highlights": [
      "Rooftop garden and party deck",
      "Vastu-compliant layouts with cross ventilation",
      "Walking distance to schools, hospitals and daily shopping",
      "Rainwater harvesting and solar-assisted common lighting"
    ],
    "amenities": [
      "Gym",
      "CCTV security",
      "Swimming pool",
      "Rooftop garden",
      "Rainwater harvesting",
      "Lift",
      "Power backup",
      "Clubhouse"
    ],
    "about": "Rohan Casabella is a residential development by Rohan Corporation at Yeyyadi, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-mall": {
    "photos": [
      "/projects/rohan-mall-1.jpg",
      "/projects/rohan-mall-2.jpg",
      "/projects/rohan-mall-3.jpg",
      "/projects/rohan-mall-4.jpg"
    ],
    "configurations": [
      "Retail shops",
      "Office floors"
    ],
    "sizes": "220 – 4,800 sq ft",
    "priceFrom": 5100000,
    "floors": 14,
    "units": 120,
    "possession": "Launching soon",
    "highlights": [
      "Earthquake-resistant RCC frame structure",
      "Walking distance to schools, hospitals and daily shopping",
      "High-speed lifts with generator backup",
      "Rooftop garden and party deck"
    ],
    "amenities": [
      "Lift",
      "CCTV security",
      "Power backup",
      "Indoor games",
      "Rooftop garden",
      "Clubhouse",
      "Covered parking",
      "Visitor parking"
    ],
    "about": "Rohan Mall is a commercial development by Rohan Corporation at Bikarnakatte, Mangalore. A destination for shopping, dining and offices with ample parking."
  },
  "rohan-park": {
    "photos": [
      "/projects/rohan-park-1.jpg",
      "/projects/rohan-park-2.jpg",
      "/projects/rohan-park-3.jpg",
      "/projects/rohan-park-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,750 – 2,900 sq ft",
    "priceFrom": 12500000,
    "floors": 7,
    "units": 56,
    "possession": "Launching soon",
    "highlights": [
      "Covered car parking for every home",
      "Gated entry with CCTV and 24x7 security",
      "Walking distance to schools, hospitals and daily shopping",
      "Rainwater harvesting and solar-assisted common lighting"
    ],
    "amenities": [
      "Swimming pool",
      "Clubhouse",
      "Gym",
      "Rooftop garden",
      "Covered parking",
      "Children's play area",
      "Visitor parking",
      "CCTV security"
    ],
    "about": "Rohan Park is a residential development by Rohan Corporation at Kotekar, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "rohan-retreat": {
    "photos": [
      "/projects/rohan-retreat-1.jpg",
      "/projects/rohan-retreat-2.jpg",
      "/projects/rohan-retreat-3.jpg",
      "/projects/rohan-retreat-4.jpg"
    ],
    "configurations": [
      "1 BHK",
      "2 BHK"
    ],
    "sizes": "640 – 1,120 sq ft",
    "priceFrom": 4500000,
    "floors": 12,
    "units": 48,
    "possession": "Launching soon",
    "highlights": [
      "Rainwater harvesting and solar-assisted common lighting",
      "Covered car parking for every home",
      "Earthquake-resistant RCC frame structure",
      "Vastu-compliant layouts with cross ventilation"
    ],
    "amenities": [
      "Indoor games",
      "Rooftop garden",
      "Visitor parking",
      "Clubhouse",
      "Power backup",
      "Covered parking",
      "Rainwater harvesting",
      "Children's play area"
    ],
    "about": "Rohan Retreat is a residential development by Rohan Corporation at Valencia, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "high-crest": {
    "photos": [
      "/projects/high-crest-1.jpg",
      "/projects/high-crest-2.jpg",
      "/projects/high-crest-3.jpg",
      "/projects/high-crest-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK Duplex"
    ],
    "sizes": "1,900 – 3,400 sq ft",
    "priceFrom": 16500000,
    "floors": 9,
    "units": 72,
    "possession": "Ready to move in",
    "highlights": [
      "Rainwater harvesting and solar-assisted common lighting",
      "Gated entry with CCTV and 24x7 security",
      "Earthquake-resistant RCC frame structure",
      "Covered car parking for every home"
    ],
    "amenities": [
      "Power backup",
      "Clubhouse",
      "Children's play area",
      "Rainwater harvesting",
      "Rooftop garden",
      "Covered parking",
      "Swimming pool",
      "Visitor parking"
    ],
    "about": "High Crest is a residential development by Rohan Corporation at Kadri Kambala, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "zorion": {
    "photos": [
      "/projects/zorion-1.jpg",
      "/projects/zorion-2.jpg",
      "/projects/zorion-3.jpg",
      "/projects/zorion-4.jpg"
    ],
    "configurations": [
      "2 BHK",
      "3 BHK"
    ],
    "sizes": "1,150 – 1,680 sq ft",
    "priceFrom": 6800000,
    "floors": 12,
    "units": 48,
    "possession": "Ready to move in",
    "highlights": [
      "Gated entry with CCTV and 24x7 security",
      "Vastu-compliant layouts with cross ventilation",
      "Earthquake-resistant RCC frame structure",
      "Rainwater harvesting and solar-assisted common lighting"
    ],
    "amenities": [
      "CCTV security",
      "Indoor games",
      "Covered parking",
      "Rooftop garden",
      "Power backup",
      "Rainwater harvesting",
      "Lift",
      "Clubhouse"
    ],
    "about": "Zorion is a residential development by Rohan Corporation at Jeppinamogaru, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "victoria": {
    "photos": [
      "/projects/victoria-1.jpg",
      "/projects/victoria-2.jpg",
      "/projects/victoria-3.jpg",
      "/projects/victoria-4.jpg"
    ],
    "configurations": [
      "2 BHK",
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,240 – 2,450 sq ft",
    "priceFrom": 8100000,
    "floors": 12,
    "units": 48,
    "possession": "Ready to move in",
    "highlights": [
      "Walking distance to schools, hospitals and daily shopping",
      "Rooftop garden and party deck",
      "High-speed lifts with generator backup",
      "Vastu-compliant layouts with cross ventilation"
    ],
    "amenities": [
      "Rainwater harvesting",
      "Power backup",
      "Lift",
      "Swimming pool",
      "Children's play area",
      "Clubhouse",
      "CCTV security",
      "Gym"
    ],
    "about": "Victoria is a residential development by Rohan Corporation at Yeyyadi, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "primero": {
    "photos": [
      "/projects/primero-1.jpg",
      "/projects/primero-2.jpg",
      "/projects/primero-3.jpg",
      "/projects/primero-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK"
    ],
    "sizes": "1,750 – 2,900 sq ft",
    "priceFrom": 12500000,
    "floors": 7,
    "units": 42,
    "possession": "Ready to move in",
    "highlights": [
      "Walking distance to schools, hospitals and daily shopping",
      "Rooftop garden and party deck",
      "Gated entry with CCTV and 24x7 security",
      "Rainwater harvesting and solar-assisted common lighting"
    ],
    "amenities": [
      "Gym",
      "Indoor games",
      "Covered parking",
      "Power backup",
      "Visitor parking",
      "Rainwater harvesting",
      "Rooftop garden",
      "CCTV security"
    ],
    "about": "Primero is a residential development by Rohan Corporation at Padil, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "ventura": {
    "photos": [
      "/projects/ventura-1.jpg",
      "/projects/ventura-2.jpg",
      "/projects/ventura-3.jpg",
      "/projects/ventura-4.jpg"
    ],
    "configurations": [
      "1 BHK",
      "2 BHK"
    ],
    "sizes": "640 – 1,120 sq ft",
    "priceFrom": 4500000,
    "floors": 14,
    "units": 84,
    "possession": "Ready to move in",
    "highlights": [
      "Walking distance to schools, hospitals and daily shopping",
      "High-speed lifts with generator backup",
      "Rainwater harvesting and solar-assisted common lighting",
      "Covered car parking for every home"
    ],
    "amenities": [
      "Visitor parking",
      "Swimming pool",
      "Children's play area",
      "Clubhouse",
      "Lift",
      "CCTV security",
      "Rainwater harvesting",
      "Rooftop garden"
    ],
    "about": "Ventura is a residential development by Rohan Corporation at Bejai Main Road, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  },
  "micasa": {
    "photos": [
      "/projects/micasa-1.jpg",
      "/projects/micasa-2.jpg",
      "/projects/micasa-3.jpg",
      "/projects/micasa-4.jpg"
    ],
    "configurations": [
      "3 BHK",
      "4 BHK Duplex"
    ],
    "sizes": "1,900 – 3,400 sq ft",
    "priceFrom": 17100000,
    "floors": 18,
    "units": 144,
    "possession": "Ready to move in",
    "highlights": [
      "Vastu-compliant layouts with cross ventilation",
      "Rainwater harvesting and solar-assisted common lighting",
      "Rooftop garden and party deck",
      "Earthquake-resistant RCC frame structure"
    ],
    "amenities": [
      "Gym",
      "CCTV security",
      "Indoor games",
      "Children's play area",
      "Rooftop garden",
      "Clubhouse",
      "Visitor parking",
      "Swimming pool"
    ],
    "about": "Micasa is a residential development by Rohan Corporation at Bejai Main Road, Mangalore. Thoughtfully planned homes with generous light, cross ventilation and amenities for the whole family."
  }
};

/**
 * Every project in rohan-projects.ts is a Rohan Corporation development (from the company's own
 * project list), so the builder defaults to it. Projects by other developers can set `builder`
 * on their PROJECT_SAMPLES entry and /builders picks them up automatically.
 */
export const DEFAULT_BUILDER = "Rohan Corporation";

export function projectBuilder(slug: string): string {
  return PROJECT_SAMPLES[slug]?.builder?.trim() || DEFAULT_BUILDER;
}

export function builderSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
