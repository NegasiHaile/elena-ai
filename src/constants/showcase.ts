/**
 * Hand-picked outputs shown in demo mode (no models: GitHub Pages, or local dev
 * without HF_TOKEN / HF_SPACE_URL) for a built-in sample, instead of generated
 * placeholders: three Tigrinya translations of the same clinical instruction
 * that differ in wording, terminology and completeness, the kind of hard case
 * the arena is for.
 *
 * Outputs appear as Model A, B, C in this order; which models sit behind them
 * is random, as in any round. A showcase applies only when the text is exactly
 * the sample's text and the languages match.
 */
export type Showcase = {
  task: "translation";
  /** Index into SAMPLE_PROMPTS. */
  sample: number;
  source: string;
  target: string;
  outputs: string[];
};

export const SHOWCASES: Showcase[] = [
  {
    task: "translation",
    sample: 0,
    source: "en",
    target: "ti",
    outputs: [
      "ንሕማም ሳንቡእካ ንምፍዋስ ጸረ-ነፍሳትካ (ኣሞክሲሲሊን 500 ሚሊግራም) ኣብ መዓልቲ ሰለስተ ግዜ ንሓሙሽተ መዓልታት ውሰድ፡ ዋላ’ውን ጽቡቕ እንተተሰምዓካ ድማ ምውዳእ። ምትንፋስ እንተጸጊምካ፡ ደም ክትስዓል እንተጸጊምካ፡ ወይ ድሕሪ ሰለስተ መዓልቲ ጌና ሰዓል እንተሃልዩካ ብሓንሳብ ናብ ሆስፒታል ተመለስ።",
      "ጸረ-ነፍሳትካ (ኣሞክሲኪሊን 500 mg) ኒሞንያኻ ንምሕካም ኣብ መዓልቲ ሰለስተ ግዜ ወሲድካ፡ ዋላ\"ውን ጽቡቕ ይስመዓካ እንተ\"ሎ ወድኣዮ። ምትንፋስ፡ ደም ምስዓል፡ ወይ እውን ድሕሪ ሰለስተ መዓልቲ ረስኒ ምስዝህልወካ፡ ናብ ሕክምና ብቕልጡፍ ተመለስ።",
      "ንሕማም ሳንቡእ (Pneumonia) ንምሕካም፡ እቲ ኣንቲባዮቲክስ (Amoxicillin 500 mg) ኣብ መዓልቲ ሰለስተ ግዜ፡ ንሓሙሽተ መዓልታት ውሰዶ። ዋላ እኳ ጽቡቕ እንተተሰሚዑካ፡ እቲ መድሃኒት ክሳብ መወዳእታ ክትውድኦ ኣለካ። ምስትንፋስ እንተኣጸጊሙካ፡ ደም ዝተሓወሶ ሳዓል እንተሳዒልካ፡ ወይ ድማ ድሕሪ ሰለስተ መዓልታት ረስኒ እንተዘይጠፊኡ፡ ብቕልጡፍ ናብ ሆስፒታል ተመለስ።",
    ],
  },
];
