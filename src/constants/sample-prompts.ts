import type { DomainId } from "./domains";

/**
 * Built-in English prompt set, browsable with Prev / Next.
 *
 * Deliberately hard clinical content: prescriptions with drug names and doses,
 * test results and diagnoses, and patients describing symptoms in their own
 * words. Medical terms, numbers and units are where translation, speech
 * recognition and speech synthesis most often fail. Keep each prompt under
 * the TTS limit (100 words) and the doses realistic.
 */
export const SAMPLE_PROMPTS: { domain: DomainId; text: string }[] = [
  // Prescriptions and medication instructions
  {
    domain: "health",
    // Low-severity community-acquired pneumonia in adults: amoxicillin 500 mg three times a day for 5 days.
    text: "Take your antibiotics (amoxicillin 500 mg) three times a day for five days to treat your pneumonia, and finish them even if you feel better. Come back to the hospital at once if you find it hard to breathe, cough up blood, or still have a fever after three days.",
  },
  {
    domain: "health",
    text: "Your malaria rapid test is positive for Plasmodium falciparum. Take artemether-lumefantrine twice a day for three days, always with food or milk.",
  },
  {
    domain: "health",
    text: "Your blood pressure is 160 over 100. Take amlodipine 5 mg every morning, reduce the salt in your food, and come back in two weeks so we can check it again.",
  },
  {
    domain: "health",
    text: "Do not take ibuprofen while you are on warfarin, because it increases the risk of bleeding. Use paracetamol for the pain instead.",
  },
  {
    domain: "health",
    text: "Give your child oral rehydration solution after every loose stool, together with one zinc tablet a day for ten days.",
  },
  {
    domain: "health",
    text: "Promethazine can make you drowsy. Do not drive or operate machinery after taking it, and avoid alcohol while you are on this medicine.",
  },

  // Test results and diagnoses
  {
    domain: "health",
    text: "Your fasting blood glucose is 9.2 mmol/L and your HbA1c is 8.1%, which confirms type 2 diabetes. We will start metformin 500 mg once a day with your evening meal.",
  },
  {
    domain: "health",
    text: "The chest X-ray shows a cavity in the upper lobe of your right lung. We need two sputum samples to test for tuberculosis before we start treatment.",
  },
  {
    domain: "health",
    text: "Your HIV viral load is undetectable, which means the treatment is working. Keep taking tenofovir, lamivudine and dolutegravir every day at the same time.",
  },
  {
    domain: "health",
    text: "Your haemoglobin is 7.5 g/dL, which is severe anaemia. We will give you ferrous sulfate and folic acid, and test your blood again in four weeks.",
  },
  {
    domain: "health",
    text: "The ultrasound shows a 4 cm cyst on your left ovary. It is most likely benign, but we will repeat the scan in six weeks to make sure it has not grown.",
  },

  // Patients describing symptoms
  {
    domain: "health",
    text: "Doctor, since yesterday I have had a burning pain when I urinate, and I need to go to the toilet every hour. Is this an infection?",
  },
  {
    domain: "health",
    text: "My chest feels tight when I climb the stairs, and the pain spreads to my left arm and jaw. Should I be worried?",
  },
  {
    domain: "health",
    text: "I am eight weeks pregnant and I have been vomiting every morning. Is it safe to take this medicine, or could it harm my baby?",
  },
  {
    domain: "health",
    text: "I ran out of insulin last week, and now I am always thirsty, I urinate a lot and I feel very weak. What should I do?",
  },

  // Procedures and discharge
  {
    domain: "health",
    text: "You will have the operation under general anaesthesia tomorrow morning. Do not eat or drink anything after midnight, and take off any jewellery before you come.",
  },
  {
    domain: "health",
    text: "After the caesarean section, keep the wound clean and dry. Come back at once if you have a fever, heavy bleeding or pus coming from the incision.",
  },
];
