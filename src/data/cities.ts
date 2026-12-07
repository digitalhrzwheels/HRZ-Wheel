export type City = { name: string; href: string | null };

export const cities: City[] = [
  // row 1
  { name: "Irvine",           href: "/rim-repair-irvine" },
  { name: "Anaheim",          href: null },
  { name: "Huntington Beach", href: "/mobile-rim-repair-huntington-beach" },
  // row 2
  { name: "Costa Mesa",       href: "/alloy-wheel-repair-costa-mesa" },
  { name: "Newport Beach",    href: "/curb-rash-repair-newport-beach" },
  { name: "Santa Ana",        href: null },
  // row 3
  { name: "Orange",           href: null },
  { name: "Fullerton",        href: null },
  { name: "Garden Grove",     href: null },
  // row 4
  { name: "Laguna Beach",     href: null },
  { name: "Laguna Niguel",    href: null },
  { name: "Mission Viejo",    href: null },
  // row 5
  { name: "Tustin",           href: null },
  { name: "Fountain Valley",  href: null },
  { name: "Brea",             href: null },
  // row 6
  { name: "Yorba Linda",      href: null },
  { name: "Lake Forest",      href: null },
  { name: "Aliso Viejo",      href: null },
];
