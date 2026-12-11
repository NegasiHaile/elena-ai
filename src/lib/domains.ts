export const DOMAINS = [
  { id: "general", label: "General" },
  { id: "health", label: "Health" },
  { id: "education", label: "Education" },
  { id: "agriculture", label: "Agriculture" },
  { id: "sport", label: "Sport" },
  { id: "culture", label: "Culture" },
  { id: "news", label: "News" },
  { id: "politics", label: "Politics" },
  { id: "tech", label: "Tech" },
  { id: "legal", label: "Legal" },
  { id: "construction", label: "Construction" },
  { id: "business", label: "Business" },
  { id: "environment", label: "Environment" },
] as const;

export type DomainId = (typeof DOMAINS)[number]["id"];

export const DEFAULT_DOMAIN: DomainId = "general";

export const DOMAIN_IDS = DOMAINS.map((d) => d.id) as DomainId[];

export function isDomain(value: unknown): value is DomainId {
  return typeof value === "string" && (DOMAIN_IDS as string[]).includes(value);
}

export function domainLabel(id: string) {
  return DOMAINS.find((d) => d.id === id)?.label ?? id;
}

/** Built-in English prompt set, browsable with Prev / Next. */
export const SAMPLE_PROMPTS: { domain: DomainId; text: string }[] = [
  { domain: "general", text: "The meeting has been moved to Thursday morning because of the public holiday." },
  { domain: "general", text: "Please keep the gate closed so the goats do not wander onto the road." },
  { domain: "health", text: "Take one tablet twice a day after meals and finish the full course, even if you feel better." },
  { domain: "health", text: "Children under five should sleep under a treated mosquito net every night." },
  { domain: "education", text: "Registration for the national exam closes at the end of this month." },
  { domain: "education", text: "Every morning the students gather in the yard, sing the school song and walk quietly to their classrooms." },
  { domain: "agriculture", text: "Plant the maize seeds after the first heavy rain, about five centimetres deep." },
  { domain: "agriculture", text: "Rotate your crops each season to keep the soil healthy and reduce pests." },
  { domain: "sport", text: "The home team equalised in the final minute and the match went to penalties." },
  { domain: "culture", text: "The festival brings together musicians and poets from every region of the country." },
  { domain: "news", text: "Heavy rains have closed the main road between the two cities since Tuesday." },
  { domain: "politics", text: "Parliament will debate the new budget proposal next week." },
  { domain: "tech", text: "Restart your phone and connect to Wi-Fi before installing the update." },
  { domain: "legal", text: "Every citizen has the right to a fair and public hearing within a reasonable time." },
  { domain: "construction", text: "Workers must wear helmets and safety boots at all times on the building site." },
  { domain: "business", text: "You can repay the loan in twelve monthly instalments with no early repayment fee." },
  { domain: "environment", text: "Planting trees along the river helps prevent soil erosion during the rainy season." },
];
