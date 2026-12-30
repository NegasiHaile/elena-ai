# How to evaluate one translation round

This guide walks you through one round on the **MT** (machine translation) page of ELENAU AI, from picking your languages to submitting your judgement. A round takes a few minutes.

In a round you compare two or more anonymous translations of the same text and choose the better one or, for sample texts, put them in order from best to worst and give each a score. You only see which AI models wrote them after you submit, so your judgement isn't swayed by their names.

You will need to read the source language and be fluent in the target language.

## 1. Choose the languages

![The language bar, with English on the left and Tigrinya on the right](../../public/guide/mt-1-languages.webp)

At the top of the page, the left side is the language of the text (**from**) and the right side is the language to translate it into (**to**).

- Click a language name to choose it, or open the arrow (⌄) next to the names to search the full list.
- The ⇆ button in the middle swaps the two sides.

Pick a target language that you speak well: you will be judging translations into it.

## 2. Check the text

![The Data menu set to Health sample data, and the text box with the English text](../../public/guide/mt-2-text.webp)

The **Data** menu on the right says where the text comes from:

- **A sample dataset** (here, _Health sample data_): ready-made texts. The first one loads for you.
- **Custom text**: type or paste your own text into the box, up to 250 words.

Read the text in the box before you go on, so you know what the translations should say.

## 3. Translate

![After clicking Translate: three translations, labelled Model A, Model B and Model C](../../public/guide/mt-3-translate.webp)

Click **Translate**. After a moment, two translations appear on the right, labelled **Model A** and **Model B**. Sample texts can show more, as in the example. The labels are anonymous; the real model names are hidden until you submit.

Read each translation carefully and compare it with the original text. Things to look for:

- **Meaning:** does it say the same thing as the original, with nothing missing, added or changed?
- **Fluency:** does it read naturally to a native speaker?
- **Terms:** are names, numbers, doses and technical words right?

## 4. Put the translations in order

![The ↑ and ↓ arrows on each card; Model B has been moved to the top](../../public/guide/mt-4-order.webp)

Use the **↑** and **↓** arrows on each card to put the translations in order, **best at the top**. In the example, Model B was the best, so it was moved up to first place. With your own text there are no arrows and no stars: just click **Translation A is better** or **Translation B is better**, then go to step 6. After you submit you can copy the translation you chose, and only that one, so choose the one you would really use.

## 5. Score each translation

![Stars given: Model B 5, Model A 4, Model C 2](../../public/guide/mt-5-score.webp)

Give every translation a score from **1 to 5 stars** by clicking a star:

| Stars | Meaning |
| --- | --- |
| ★★★★★ | Perfect, or nearly: correct and natural |
| ★★★★ | Good: small slips that don't change the meaning |
| ★★★ | Understandable, but with clear mistakes |
| ★★ | Hard to follow, or part of the meaning is wrong |
| ★ | Wrong or unusable |

Every translation needs a score before you can submit.

The scores also decide the final ranking: a translation with more stars is ranked above one with fewer, whatever their order on screen. The order you set with the arrows breaks ties between translations with the same score.

## 6. Pick the domain

![The domain bar with Health selected](../../public/guide/mt-6-domain.webp)

Choose the topic the text is about: **General, Health, Agriculture, Education, Sport** or **Legal**. Sample texts come with their domain already selected (here, _Health_); change it if it doesn't fit. Anything that isn't one of the named topics belongs in **General**.

## 7. Submit

![The Submit button, ready to click](../../public/guide/mt-7-submit.webp)

When every translation is in order and scored and the domain is set, click **Submit**. Each round takes one submission, so check your answers first.

## 8. See the results

![After submitting: model names revealed, with #1, #2 and #3 next to the stars](../../public/guide/mt-8-reveal.webp)

Your evaluation is recorded and the page shows:

- **The model names** next to each label (for example, _Model B · MADLAD-400 MT 3B_).
- **#1, #2, #3**, if you put them in order: the final ranking. The best translation is highlighted.
- The message _"Thanks — your evaluation was recorded."_

## 9. Go on to the next text

![Prev and Next to move between sample texts, and Next prompt to start the next round](../../public/guide/mt-9-next.webp)

- Click **Next prompt** to load the next sample text and start a new round.
- Use **Prev** and **Next** to move between the sample texts yourself (the counter shows where you are, for example _1/17_).
- With custom text, or on the last sample, the button says **New round**: it clears the results so you can change the text and click **Translate** again.

## Good to know

- **One translation only:** if just one model supports your language pair, you see a single translation. Give it a score, pick the domain and submit; there is nothing to put in order.
- **Too long:** if your custom text is over 250 words, the box tells you how many words to remove before you can translate.
- **Your votes build the [leaderboard](https://negasihaile.github.io/elena-ai/leaderboard/)**, which ranks the models for each language and domain.
