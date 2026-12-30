"use client";

import { useCallback, useEffect } from "react";
import { toast } from "sonner";
import { slotLabel, WINNERS, type Winner } from "./models";

/**
 * Who may take an output away. In a round that asks which output is better,
 * people can copy or download only the one they chose, and only after
 * submitting: a reason to judge genuinely, as the better result is the reward.
 * Until then nothing is decided, so they can change their choice freely.
 *
 * Everything about that rule is here: when an output is available, the
 * messages, and blocking the ways of copying text from the page (Ctrl+C, the
 * right-click menu, cut, dragging). The cards only ask `access` and `take`.
 *
 * It runs in the browser, where the outputs already are, so it is an incentive
 * and not protection against someone using developer tools or a screenshot.
 */

/** Open: can be taken. Locked: can be read or played, but not taken. */
export type OutputAccess = "open" | "locked";

/** Marks a locked output's text in the page, so a selection can be checked against it. */
const LOCKED = "data-output-locked";

/** Put these on the element that holds an output's text. */
export const guardedText = (access: OutputAccess) => (access === "locked" ? { [LOCKED]: true } : {});

/** Whether the selection takes text from a locked output. */
function selectionIsLocked() {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return false;
  const range = selection.getRangeAt(0);
  return [...document.querySelectorAll(`[${LOCKED}]`)].some((el) => {
    if (!range.intersectsNode(el)) return false;
    // The part of the selection inside this output: touching its edge doesn't count.
    const part = document.createRange();
    part.selectNodeContents(el);
    if (range.compareBoundaryPoints(Range.START_TO_START, part) > 0) part.setStart(range.startContainer, range.startOffset);
    if (range.compareBoundaryPoints(Range.END_TO_END, part) < 0) part.setEnd(range.endContainer, range.endOffset);
    return !!part.toString().trim();
  });
}

/**
 * The rule above for one round. `guarded`: the round asks which output is
 * better. `choice`: the one picked so far, which counts once `submitted`.
 * `name` is what an output is called ("Translation"), `verb` how it is taken.
 */
export function useOutputGuard({ guarded, choice, submitted, name, verb }: { guarded: boolean; choice: Winner | null; submitted: boolean; name: string; verb: "copy" | "download" }) {
  const access = (slot: number): OutputAccess => (!guarded || (submitted && choice === WINNERS[slot]) ? "open" : "locked");

  /** Why a locked output can't be taken, for the button's hint and the message on trying. */
  const lockedReason = !choice
    ? `Choose the better ${name.toLowerCase()} first`
    : !submitted
      ? `Submit your choice first to ${verb}`
      : `You can't ${verb} this one. You chose ${name} ${slotLabel(WINNERS.indexOf(choice))}.`;

  /** Say why an output can't be taken. One message at a time, however often it is tried. */
  const refuse = useCallback(() => {
    toast.error(lockedReason, { id: "output-guard" });
  }, [lockedReason]);

  useEffect(() => {
    if (!guarded) return;
    function check(event: Event) {
      // Text people typed themselves is theirs to copy.
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (!selectionIsLocked()) return;
      event.preventDefault();
      event.stopPropagation();
      refuse();
    }
    const events = ["copy", "cut", "dragstart"];
    for (const type of events) document.addEventListener(type, check, true);
    return () => {
      for (const type of events) document.removeEventListener(type, check, true);
    };
  }, [guarded, refuse]);

  /** Copy or download an output with `action`, if this person may. */
  async function take(slot: number, action: () => Promise<void>, done: string) {
    if (access(slot) === "locked") return refuse();
    try {
      await action();
      toast.success(done);
    } catch {
      toast.error("That didn't work. Please try again.");
    }
  }

  return { access, lockedReason, take };
}

/** Save an audio output (a data URL) as a file. The name says only which output it is, never the model. */
export async function downloadAudio(src: string, name: string) {
  const blob = await (await fetch(src)).blob();
  const type = blob.type.split("/")[1]?.replace(/^x-/, "") || "wav";
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.${{ mpeg: "mp3", wave: "wav", mp4: "m4a" }[type] ?? type}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
