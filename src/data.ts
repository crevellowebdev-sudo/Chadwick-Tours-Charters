export const company = {
  name: "Chadwick Tours & Charters Inc.",
  phone: "647-886-4503",
  email: "chadwicktours@gmail.com",
  website: "https://chadwicktours.com",
};
export function gmailComposeUrl(subject = "", body = "") {
  const params = new URLSearchParams({ view: "cm", fs: "1", to: company.email });
  if (subject) params.set("su", subject);
  if (body) params.set("body", body);
  return `https://mail.google.com/mail/?${params.toString()}`;
}
export const navigation = [
  { label: "Home", path: "/" },
  { label: "Services", path: "/services" },
  { label: "About", path: "/about" },
  { label: "FAQ", path: "/faq" },
  { label: "Contact", path: "/contact" },
];
export const inquiryOptions = [
  { value: "niagara-falls-tour", label: "Niagara Falls Tour" },
  { value: "wine-tasting", label: "Wine Tasting" },
  { value: "private-charter", label: "Private Charter" },
  { value: "corporate-event", label: "Corporate Event" },
  { value: "special-event", label: "Special Event" },
  { value: "shuttle-service", label: "Shuttle Service" },
  { value: "other", label: "Other" },
];
export function quoteUrl(service?: string) {
  return `/contact/${service ? `?service=${service}` : ""}#general-inquiries`;
}

export const destinations = [
  {
    name: "Niagara Falls",
    region: "Ontario",
    image: "niagara",
    alt: "Horseshoe Falls and the Niagara River in summer",
  },
  {
    name: "Windsor",
    region: "Ontario",
    image: "windsor",
    alt: "Windsor waterfront overlooking the Detroit skyline",
  },
  {
    name: "Hamilton",
    region: "Ontario",
    image: "hamilton",
    alt: "Webster's Falls surrounded by summer greenery in Hamilton",
  },
  {
    name: "Toronto",
    region: "Ontario",
    image: "toronto",
    alt: "Toronto skyline and CN Tower across the harbour",
  },
  {
    name: "Kingston",
    region: "Ontario",
    image: "kingston",
    alt: "Historic Kingston City Hall beside Confederation Park",
  },
  {
    name: "Ottawa",
    region: "Ontario",
    image: "ottawa",
    alt: "Ottawa's Parliament Hill overlooking the river",
  },
  {
    name: "Montr\u00e9al",
    region: "Quebec",
    image: "montreal",
    alt: "Summer terraces and architecture in Old Montreal",
  },
  {
    name: "Qu\u00e9bec City",
    region: "Quebec",
    image: "quebec",
    alt: "Chateau Frontenac above historic Quebec City",
  },
];
export const vehicles = [
  {
    name: "Prevost Motorcoach",
    short: "Motorcoach",
    capacity: 54,
    image: "prevost",
    description:
      "Our Prevost Motorcoach accommodates up to 54 passengers. Get in touch to discuss transportation for your group.",
    alt: "Client-supplied reference image of a white Prevost motorcoach",
    note: "Supplied vehicle reference image. Photography to be confirmed.",
  },
  {
    name: "Mercedes-Benz Sprinter 2500",
    short: "Mercedes-Benz Sprinter",
    capacity: 14,
    image: "sprinter",
    description:
      "Our Mercedes-Benz Sprinter 2500 accommodates up to 14 passengers for tours and private group transportation.",
    alt: "Authentic Chadwick black Mercedes-Benz Sprinter beside a tree-lined driveway",
    note: "Chadwick vehicle photography.",
  },
  {
    name: "Ford E-350 Econoline Passenger Van",
    short: "Ford Passenger Van",
    capacity: 14,
    image: "ford",
    description:
      "Our Ford E-350 Econoline Passenger Van accommodates up to 14 passengers. Tell us where your group needs to go.",
    alt: "Authentic Chadwick Ford E-350 passenger van parked outside a church",
    note: "Chadwick vehicle photography.",
  },
];

// Verified facts and existing-site copy only. Exact handoff copy is pending; see CONTENT-NOTES.md.
export const services = [
  {
    id: "niagara-falls-tour",
    name: "Niagara Falls Tour",
    short: "Niagara Falls",
    image: "niagara",
    paragraphs: [
      "Our tour departs from Toronto and takes you to the iconic sights that make Niagara Falls one of the world's most popular vacation and tour destinations. Downtown Toronto and Mississauga pickup options are available.",
      "Our Toronto to Niagara Falls day tour package is designed for travelers who want to experience Niagara Falls on a scheduled timeline. The 3 hours of free time included in our daily tour are great for exploring all the additional things that Niagara Falls has to offer, such as walking along the Falls, visiting the Table Rock Centre, enjoying rides and arcades at Clifton Hills, ziplining to the Falls, and savoring good food at various restaurants in the area.",
    ],
    cta: "Book Now",
  },
  {
    id: "wine-tasting",
    name: "Niagara Wine Tasting Tour",
    short: "Wine Tasting",
    image: "vineyard",
    paragraphs: [
      "Explore Niagara wine country with Chadwick Tours & Charters. Contact us to ask about the Niagara Wine Tasting Tour and discuss your plans.",
    ],
    cta: "Ask About Wine Tasting",
  },
  {
    id: "private-charter",
    name: "Private Charter",
    short: "Private Charter",
    image: "sprinter",
    paragraphs: [
      "Private charter transportation across Ontario and Quebec. Share your destination, group size and travel plans, and contact Chadwick for a quote.",
    ],
    cta: "Request a Private Charter Quote",
  },
  {
    id: "corporate-event",
    name: "Corporate Event Transportation",
    short: "Corporate Events",
    image: "toronto",
    paragraphs: [
      "Contact Chadwick to discuss transportation for your corporate event. Let us know the dates, locations and number of passengers so we can help you plan your group transportation.",
    ],
    cta: "Plan Corporate Transportation",
  },
  {
    id: "special-event",
    name: "Special Event Transportation",
    short: "Special Events",
    image: "ford",
    paragraphs: [
      "Planning a special event? Speak with Chadwick about group transportation across Ontario and Quebec, and tell us what you have in mind.",
    ],
    cta: "Plan Special Event Transportation",
  },
  {
    id: "shuttle-service",
    name: "Shuttle Services",
    short: "Shuttles",
    image: "sprinter",
    paragraphs: [
      "Get in touch to discuss shuttle services for your group. Share your pickup and drop-off locations, dates and passenger numbers when requesting a quote.",
    ],
    cta: "Ask About Shuttle Services",
  },
];

export const pageMeta: Record<string, { title: string; description: string }> =
  {
    "/": {
      title: "Chadwick Tours & Charters | Beyond the Destination",
      description:
        "Your next trip starts here. Sightseeing tours, private charters, event transportation and shuttles across Ontario and Quebec with Chadwick Tours & Charters.",
    },
    "/services/": {
      title: "Tours, Charters & Transportation | Chadwick",
      description:
        "Discover Niagara Falls tours, wine tasting, private charters, corporate and special event transportation, and shuttle services with Chadwick.",
    },
    "/about/": {
      title: "About Chadwick | The People Behind the Journey",
      description:
        "Meet Chadwick Tours & Charters. With 20 years of tour experience, we are committed to friendly and courteous service across Ontario and Quebec.",
    },
    "/faq/": {
      title: "Frequently Asked Questions | Chadwick",
      description:
        "Find information about Chadwick tours, service coverage, passenger capacities, pickup options and transportation inquiries.",
    },
    "/contact/": {
      title: "Contact & Request a Quote | Chadwick",
      description:
        "Plan your next journey with Chadwick Tours & Charters. Call 647-886-4503 or send an inquiry about tours, charters, events and shuttles.",
    },
  };
