export interface OfficeLocationInfo {
  id: "head-office" | "branch-office";
  heading: string;
  footerLabel: string;
  city: string;
  address: string;
  phoneDisplay: string;
  phoneHref: string;
}

export const HEAD_OFFICE_ADDRESS =
  "Minimac Center #118, First Floor, Arcot Road, Valasaravakkam, Tamil Nadu, Chennai – 600087";

export const BRANCH_OFFICE_ADDRESS =
  "Plot No: 22, 23, 24, 2nd Floor, Durga Bhavani Towers, Thirsul Layout, Near RTO Check Post, NH 207, Bagalur Road, Tamil Nadu, Hosur – 635103";

export const OFFICE_LOCATIONS: OfficeLocationInfo[] = [
  {
    id: "head-office",
    heading: "INDIA - Head office",
    footerLabel: "INDIA – HEAD OFFICE",
    city: "Chennai",
    address: HEAD_OFFICE_ADDRESS,
    phoneDisplay: "0248-455 3855",
    phoneHref: "tel:02484553855",
  },
  {
    id: "branch-office",
    heading: "INDIA - Branch office",
    footerLabel: "INDIA – BRANCH OFFICE",
    city: "Hosur",
    address: BRANCH_OFFICE_ADDRESS,
    phoneDisplay: "04344-610637",
    phoneHref: "tel:04344610637",
  },
];
