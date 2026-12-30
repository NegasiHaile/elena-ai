/**
 * Domain: a CONSTANT in the code, not in the database.
 * The database only stores the `id`, for example domain_id: "health".
 */
export const TEMPLATE_DOMAINS = [
  {
    id: "health", // never change it
    label: "Health", // shown to people
    description: "Medicine, symptoms, treatment, public-health advice and clinic visits.",
  },
  {
    id: "general",
    label: "General",
    description: "Everyday language and every topic without a domain of its own.",
  },
];
