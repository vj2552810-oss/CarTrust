export const business = {
  name: "CarTrust",
  tagline: "Buy Used Cars With Confidence",
  legalName: "CarTrust Inspection Services",
  launchCity: "Belagavi",
  state: "Karnataka",
  country: "India",
  supportEmail: "contact-0f584a3da5fc@example.invalid",
  supportPhone: "+91 98440 00000",
  address: "CarTrust Field Office, College Road, Belagavi, Karnataka 590001",
  hours: "Mon–Sat, 09:00–19:00 IST",
  coverage: "Belagavi and a 25 km radius across North Karnataka",
  pincode: "590001",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export const demoCredentials = {
  admin: { email: "admin@cartrust.in", password: "Cartrust@123" },
  customer: { email: "aarav@example.com", password: "Cartrust@123" },
  inspector: { email: "rakesh@cartrust.in", password: "Cartrust@123" },
};

export const demoNotice =
  "Demo environment: all customers, vehicles, bookings and reports shown here are fictional and labelled as demo data.";
