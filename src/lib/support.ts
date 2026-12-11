import { LANGUAGES, type Language } from "@/constants/languages";
import { serviceForTask, type Task } from "@/constants/services";
import { MODELS } from "./models";

type Ctx = { source?: Language; target?: Language; language?: Language };

/**
 * Whether the arena offers this request, going by the `services` flags in
 * src/constants/languages.ts. A translation also needs an African language on
 * at least one side (bridge languages can't be paired with each other).
 */
export function inScope(task: Task, ctx: Ctx) {
  if (task === "translation") {
    const { source, target } = ctx;
    return !!source?.services.mt && !!target?.services.mt && !(source.bridge && target.bridge);
  }
  return !!ctx.language?.services[serviceForTask(task).id];
}

export function eligibleModels(task: Task, ctx: Ctx) {
  if (!inScope(task, ctx)) return [];
  return MODELS.filter((m) => m.task === task && m.supports(ctx));
}

// In development, point out languages that have a service switched on but no model code to run it.
if (process.env.NODE_ENV === "development") {
  const partner = (language: Language) => LANGUAGES.find((l) => l.code !== language.code && l.services.mt && !l.bridge);
  const unrunnable = LANGUAGES.flatMap((language) => {
    const missing: string[] = [];
    const other = partner(language);
    if (
      language.services.mt &&
      other &&
      !eligibleModels("translation", { source: language, target: other }).length &&
      !eligibleModels("translation", { source: other, target: language }).length
    ) {
      missing.push("mt");
    }
    for (const task of ["asr", "tts"] as const) {
      if (language.services[task] && !eligibleModels(task, { language }).length) missing.push(task);
    }
    return missing.length ? [`${language.name} (${missing.join(", ")})`] : [];
  });
  if (unrunnable.length) {
    console.warn(`[languages] Service on but no model has a code for it: ${unrunnable.join("; ")}`);
  }
}
