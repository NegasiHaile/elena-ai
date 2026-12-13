/**
 * Input limits, used by the evaluation pages, the API and the static demo.
 * Change a value here and every check, counter and message follows.
 */

/** Most words in the text to translate (MT) or to speak (TTS). */
export const MAX_WORDS = { translation: 250, tts: 100 } as const;
/** Hard character cap behind the word limit (guards against one endless "word"). */
export const MAX_TEXT = 5000;

/** Speech-to-text input: the longest recording or upload, in seconds… */
export const MAX_AUDIO_SECONDS = 120;
/** …and the largest upload, in megabytes. */
export const MAX_AUDIO_MB = 2.5;

/* Derived: don't edit, change the values above. */
export const MAX_AUDIO_BYTES = MAX_AUDIO_MB * 1024 * 1024;
/** The size limit as people read it, e.g. "2 MB". */
export const MAX_AUDIO_SIZE = `${MAX_AUDIO_MB} MB`;
/** The length limit as people read it, e.g. "1 minute" or "90 seconds". */
export const MAX_AUDIO_LENGTH =
  MAX_AUDIO_SECONDS % 60 === 0
    ? `${MAX_AUDIO_SECONDS / 60} minute${MAX_AUDIO_SECONDS === 120 ? "" : "s"}`
    : `${MAX_AUDIO_SECONDS} seconds`;
