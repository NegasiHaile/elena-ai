import {
  Briefcase,
  Cpu,
  GraduationCap,
  HardHat,
  HeartPulse,
  Landmark,
  Leaf,
  MessagesSquare,
  Newspaper,
  Palette,
  Scale,
  Sprout,
  Volleyball,
} from "lucide-react";

/**
 * Evaluation domains: the eval pages' domain chips, the leaderboard's domain
 * filter and the domain stored with every vote. `id` is stored with votes and
 * used in URLs, so don't change it for an existing domain; `label` is what
 * people see; `description` says what the domain covers (for hover text and help);
 * `icon` is shown next to the label in tab bars.
 */
export const DOMAINS = [
  { id: "general", label: "General", description: "Everyday language: conversations, notices, instructions and messages.", icon: MessagesSquare },
  { id: "health", label: "Health", description: "Medicine, symptoms, treatment, public-health advice and clinic visits.", icon: HeartPulse },
  { id: "education", label: "Education", description: "Schools, exams, teaching, learning materials and student life.", icon: GraduationCap },
  { id: "agriculture", label: "Agriculture", description: "Farming, crops, livestock, weather, markets and land care.", icon: Sprout },
  { id: "sport", label: "Sport", description: "Matches, results, athletes, clubs and commentary.", icon: Volleyball },
  { id: "culture", label: "Culture", description: "Music, art, festivals, traditions, religion and history.", icon: Palette },
  { id: "news", label: "News", description: "Current events and reporting, local to international.", icon: Newspaper },
  { id: "politics", label: "Politics", description: "Government, elections, laws in the making and public policy.", icon: Landmark },
  { id: "tech", label: "Tech", description: "Phones, computers, the internet, apps and technical instructions.", icon: Cpu },
  { id: "legal", label: "Legal", description: "Rights, contracts, court proceedings and official regulations.", icon: Scale },
  { id: "construction", label: "Construction", description: "Building, engineering, materials and site safety.", icon: HardHat },
  { id: "business", label: "Business", description: "Trade, banking, loans, prices, employment and customer service.", icon: Briefcase },
  { id: "environment", label: "Environment", description: "Climate, conservation, water, pollution and natural resources.", icon: Leaf },
] as const;

export type DomainId = (typeof DOMAINS)[number]["id"];

export const DEFAULT_DOMAIN: DomainId = "general";

export const DOMAIN_IDS = DOMAINS.map((d) => d.id) as DomainId[];

export function isDomain(value: unknown): value is DomainId {
  return typeof value === "string" && (DOMAIN_IDS as string[]).includes(value);
}

export function domainDescription(id: string) {
  return DOMAINS.find((d) => d.id === id)?.description;
}

export function domainLabel(id: string) {
  return DOMAINS.find((d) => d.id === id)?.label ?? id;
}
