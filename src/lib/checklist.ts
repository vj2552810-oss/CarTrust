/**
 * CarTrust inspection checklist template.
 *
 * The visual checklist is intentionally explicit about what it does NOT cover:
 * it is a structured condition assessment, not a mechanical diagnosis, not a
 * warranty and not a guarantee against hidden defects.
 */

export type ChecklistItemTemplate = {
  code: string;
  label: string;
  helpText: string;
  requiresEvidence: boolean;
};

export type ChecklistCategoryTemplate = {
  slug: string;
  name: string;
  description: string;
  icon: string;
  items: ChecklistItemTemplate[];
};

export const INSPECTION_LIMITATIONS = [
  "Inspection is a visual and functional condition assessment at a single point in time. It is not a mechanical diagnosis, warranty or guarantee.",
  "Internal engine, gearbox, differential, ECU and structural repairs cannot be confirmed by visual inspection alone.",
  "Odometer readings are recorded as displayed by the vehicle. CarTrust does not independently verify odometer authenticity.",
  "Vehicle history, ownership, accident, loan and insurance-claim data are only shown when retrieved from an authorised provider with recorded customer consent.",
  "Test-drive observations are recorded only where the seller permits and where it is safe and lawful to do so.",
  "Price and maintenance figures are indicative estimates with stated assumptions, not appraisals or quotations.",
];

export const CHECKLIST_TEMPLATE: ChecklistCategoryTemplate[] = [
  {
    slug: "exterior",
    name: "Exterior & body",
    description: "Panels, paint, glass, lamps and visible accident repair indicators.",
    icon: "car",
    items: [
      { code: "EXT-01", label: "Front bumper, grille and bonnet fitment", helpText: "Look for panel gaps, overspray, mismatched paint and repair seams.", requiresEvidence: true },
      { code: "EXT-02", label: "Front and rear windscreen condition", helpText: "Check for cracks, chips and aftermarket replacement marks.", requiresEvidence: true },
      { code: "EXT-03", label: "Left side panels, doors and sills", helpText: "Inspect for dents, repaint texture, rust bubbling and door alignment.", requiresEvidence: true },
      { code: "EXT-04", label: "Right side panels, doors and sills", helpText: "Mirror of the left-side check; note any uneven shut lines.", requiresEvidence: true },
      { code: "EXT-05", label: "Roof, pillars and quarter panels", helpText: "Pillars are critical — uneven seams can indicate structural repair.", requiresEvidence: true },
      { code: "EXT-06", label: "Boot floor, spare wheel well and rear panel", helpText: "Look for water staining, welding marks and sealant differences.", requiresEvidence: true },
      { code: "EXT-07", label: "Lamps, indicators and reflectors", helpText: "Check for cracks, moisture and non-OEM assemblies.", requiresEvidence: false },
      { code: "EXT-08", label: "Underbody and sill visible sections", helpText: "Note scraping, dents or corrosion visible from the side.", requiresEvidence: true },
    ],
  },
  {
    slug: "interior",
    name: "Interior & cabin",
    description: "Seat wear, upholstery, controls, air-conditioning and cabin electronics.",
    icon: "seat",
    items: [
      { code: "INT-01", label: "Seat frames, upholstery and bolsters", helpText: "Wear should be consistent with the displayed odometer reading.", requiresEvidence: true },
      { code: "INT-02", label: "Dashboard, headliner and trim", helpText: "Check for cracks, sagging headliner and water marks.", requiresEvidence: true },
      { code: "INT-03", label: "Steering wheel, gear knob and pedals", helpText: "Heavy wear on low-odometer cars is a risk flag.", requiresEvidence: false },
      { code: "INT-04", label: "Air-conditioning cooling and blower", helpText: "Check cooling from cold start and all blower speeds.", requiresEvidence: false },
      { code: "INT-05", label: "Infotainment, speakers and cabin controls", helpText: "Test every switch, button, USB/aux and camera if fitted.", requiresEvidence: false },
      { code: "INT-06", label: "Windows, locks and mirrors", helpText: "Operate all glass, central locking and mirror adjustment.", requiresEvidence: false },
      { code: "INT-07", label: "Cabin odour, damp carpets and seat belts", helpText: "Dampness or belt retraction faults can indicate flood exposure.", requiresEvidence: true },
    ],
  },
  {
    slug: "tyres",
    name: "Tyres, wheels & brakes",
    description: "Tread depth, sidewall condition, wheels and visible brake components.",
    icon: "tyre",
    items: [
      { code: "TYR-01", label: "Front tyre tread depth and wear pattern", helpText: "Uneven wear points to alignment or suspension issues.", requiresEvidence: true },
      { code: "TYR-02", label: "Rear tyre tread depth and wear pattern", helpText: "Compare left and right for uneven wear.", requiresEvidence: true },
      { code: "TYR-03", label: "Sidewalls, bulges and cracking", helpText: "Note any bulge, cut or perished rubber.", requiresEvidence: true },
      { code: "TYR-04", label: "Wheel rims and spare wheel", helpText: "Check for bends, cracks and the spare's condition.", requiresEvidence: true },
      { code: "TYR-05", label: "Brake pads, discs and fluid level (visible)", helpText: "Visual check only — not a brake performance test.", requiresEvidence: true },
      { code: "TYR-06", label: "Tyre manufacturing dates and matching sets", helpText: "Mismatched or aged tyres add near-term cost.", requiresEvidence: false },
    ],
  },
  {
    slug: "engine-bay",
    name: "Engine bay & fluid condition",
    description: "Visible leaks, belts, hoses, battery and fluid condition with the engine cold and warm.",
    icon: "engine",
    items: [
      { code: "ENG-01", label: "Engine oil level and condition", helpText: "Milky or gritty oil is a serious risk flag.", requiresEvidence: true },
      { code: "ENG-02", label: "Coolant level and condition", helpText: "Check for oil contamination or rust in the reservoir.", requiresEvidence: true },
      { code: "ENG-03", label: "Visible oil or coolant leaks", helpText: "Inspect the block, valve cover and hose joints.", requiresEvidence: true },
      { code: "ENG-04", label: "Belts, hoses and wiring condition", helpText: "Cracks, fraying or non-standard joints.", requiresEvidence: true },
      { code: "ENG-05", label: "Battery age, terminals and mounting", helpText: "Check the manufacture date sticker and corrosion.", requiresEvidence: false },
      { code: "ENG-06", label: "Cold start behaviour and idle quality", helpText: "Record any hesitation, smoke or warning lights.", requiresEvidence: true },
      { code: "ENG-07", label: "Exhaust smoke assessment (cold start)", helpText: "Blue or white smoke is a significant flag.", requiresEvidence: false },
    ],
  },
  {
    slug: "mechanical",
    name: "Visible mechanical & underbody",
    description: "Suspension, steering, driveline and visible structural condition. Visual only.",
    icon: "wrench",
    items: [
      { code: "MEC-01", label: "Suspension and shock absorber condition", helpText: "Look for leaks, dents and worn bushes.", requiresEvidence: true },
      { code: "MEC-02", label: "Steering play and linkage", helpText: "Check for excessive free play or torn boots.", requiresEvidence: false },
      { code: "MEC-03", label: "CV boots and driveshaft condition", helpText: "Split boots lead to joint failure.", requiresEvidence: true },
      { code: "MEC-04", label: "Chassis, floor pan and structural members", helpText: "Critical safety area — photograph anything unusual.", requiresEvidence: true },
      { code: "MEC-05", label: "Exhaust system and mountings", helpText: "Check for holes, heavy corrosion and rattles.", requiresEvidence: true },
      { code: "MEC-06", label: "Clutch and gear selection feel (stationary)", helpText: "Note only what is safely observable.", requiresEvidence: false },
    ],
  },
  {
    slug: "electrical",
    name: "Electrical & electronics",
    description: "Battery charging, lighting, safety systems and dashboard warnings.",
    icon: "bolt",
    items: [
      { code: "ELE-01", label: "Dashboard warning lights (KOEO and running)", helpText: "Note any light that stays on, including ABS and airbag.", requiresEvidence: true },
      { code: "ELE-02", label: "Headlamps, tail lamps and indicators", helpText: "Test all functions with a second person.", requiresEvidence: false },
      { code: "ELE-03", label: "Horn, wipers, washers and defogger", helpText: "Simple but commonly missed.", requiresEvidence: false },
      { code: "ELE-04", label: "Airbag and seat-belt condition", helpText: "Check for deployed/airbag covers or cut belts.", requiresEvidence: true },
      { code: "ELE-05", label: "Charging system and battery voltage (basic)", helpText: "Use a multimeter where available; record the reading.", requiresEvidence: true },
      { code: "ELE-06", label: "Parking sensors and reversing camera", helpText: "Check operation if fitted.", requiresEvidence: false },
    ],
  },
  {
    slug: "test-drive",
    name: "Test drive observations",
    description: "Recorded only where the seller permits and it is safe and lawful.",
    icon: "road",
    items: [
      { code: "DRV-01", label: "Test drive permitted", helpText: "If not permitted, mark Not Checked and explain why.", requiresEvidence: false },
      { code: "DRV-02", label: "Acceleration and engine response", helpText: "Note hesitation, knocking or overheating.", requiresEvidence: false },
      { code: "DRV-03", label: "Braking behaviour and pedal feel", helpText: "Note pulling, vibration or a soft pedal.", requiresEvidence: false },
      { code: "DRV-04", label: "Steering alignment and tracking", helpText: "Vehicle should track straight on a level road.", requiresEvidence: false },
      { code: "DRV-05", label: "Suspension noise over bumps", helpText: "Clunks or knocks indicate worn components.", requiresEvidence: false },
      { code: "DRV-06", label: "Gearbox smoothness and clutch bite", helpText: "Manual or automatic, note any harsh shifts.", requiresEvidence: false },
    ],
  },
  {
    slug: "documents",
    name: "Documents & identity",
    description: "Document review assistance. Copies are checked for visible consistency only.",
    icon: "document",
    items: [
      { code: "DOC-01", label: "Registration certificate (Form 23 / smart card)", helpText: "Compare engine and chassis numbers with the vehicle.", requiresEvidence: true },
      { code: "DOC-02", label: "Insurance validity and claim history disclosure", helpText: "Check the policy expiry and any disclosed claims.", requiresEvidence: true },
      { code: "DOC-03", label: "PUC validity", helpText: "Record the expiry date.", requiresEvidence: true },
      { code: "DOC-04", label: "Hypothecation / loan closure (NOC if applicable)", helpText: "An active loan blocks a clean transfer.", requiresEvidence: true },
      { code: "DOC-05", label: "Seller identity and authority to sell", helpText: "Confirm the seller matches the registered owner or has authority.", requiresEvidence: true },
      { code: "DOC-06", label: "Service records and authorised service stamps", helpText: "Continuity of records supports odometer credibility.", requiresEvidence: true },
      { code: "DOC-07", label: "Odometer consistency across records", helpText: "Compare the dashboard with service invoices.", requiresEvidence: true },
    ],
  },
];

export const TOTAL_CHECKLIST_ITEMS = CHECKLIST_TEMPLATE.reduce((sum, category) => sum + category.items.length, 0);
