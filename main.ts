import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The excuse is one sentence, built from two beats:
// - the setup: a goose stole my car keys — specific, absurd, visual, and
//   nobody would dare say it out loud with a straight face;
// - the payoff, delivered deadpan: I had to win them back in a staring
//   contest — the delay is the duel itself, and the goose, famously
//   unbothered by humans, is the perfect opponent. The joke lands in two
//   seconds: goose, keys, staring contest, late. No explanation, no second
//   sentence, no "a.m." or other dotted abbreviation that would read as
//   extra sentence breaks to a naive sentence counter.
const SETUP_BEAT = "A goose stole my car keys,";
const PAYOFF_BEAT = "and I had to win them back in a staring contest.";

// The finished line, verbatim: the validator below requires the composed
// beats to equal this string exactly, so a stray edit to either beat —
// a dropped word, a doubled space, a changed ending — fails loudly
// instead of shipping a different joke.
const EXPECTED_LINE =
  "A goose stole my car keys, and I had to win them back in a staring contest.";

function buildLine(): string {
  return `${SETUP_BEAT} ${PAYOFF_BEAT}`;
}

// Entry gate: /output/entry.txt must be UTF-8 text of 1 to 200
// characters, not only white space. This line is 75 chars, 17 words.
const MIN_CHARS = 1;
const MAX_CHARS = 200;
const MAX_WORDS = 25;

const LINE = buildLine();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function wordCount(line: string): number {
  return line.trim().split(/\s+/).length;
}

function validate(line: string): void {
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    fail(`entry is ${line.length} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (line.includes("\n") || line.includes("\r")) {
    fail("entry must be a single line");
  }
  if (line.trim().length === 0) {
    fail("entry must not be blank");
  }
  if (line !== buildLine()) {
    fail("entry is not exactly the composed beats");
  }
  // The composed line must equal the verbatim expected line: the beats
  // are the joke, and any drift between them and the intended wording
  // is a bug, not a variation.
  if (line !== EXPECTED_LINE) {
    fail("entry drifted from its verbatim expected line");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
  }
  // No trailing whitespace: a stray space or tab at the end would
  // silently inflate the character count and leave a ragged line.
  if (/[ \t]$/.test(line)) {
    fail("entry must not end with trailing whitespace");
  }
  // Single sentence: exactly one terminal period, at the end, and no
  // other sentence-ending punctuation anywhere in the line.
  const terminators = (line.match(/[.!?]/g) ?? []).length;
  if (terminators !== 1 || !line.endsWith(".")) {
    fail(`entry must be a single sentence, found ${terminators} terminators`);
  }
  // 25 words or fewer: short is strong.
  const words = wordCount(line);
  if (words > MAX_WORDS) {
    fail(`entry is ${words} words, limit is ${MAX_WORDS}`);
  }
  // The joke's core must be intact: the goose, the keys, the duel.
  if (!line.startsWith("A goose stole my car keys,")) {
    fail("entry must open with the goose stealing the keys");
  }
  if (!line.endsWith("in a staring contest.")) {
    fail("entry must close with the staring contest");
  }
  if (!line.includes("goose")) {
    fail("entry must name its absurd culprit: the goose");
  }
  // Guard the single-sentence count: no dotted abbreviation may sneak
  // in and read as extra sentence breaks.
  if (/\b(a\.m\.|p\.m\.|e\.g\.|i\.e\.)/i.test(line)) {
    fail("entry must not hold a dotted abbreviation");
  }
  // Exactly one comma: the beat separator between setup and payoff.
  if ((line.match(/,/g) ?? []).length !== 1) {
    fail("entry must hold exactly one comma, between the beats");
  }
}

function main(): void {
  validate(LINE);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, LINE, "utf8");
  const written = readFileSync(target, "utf8");
  if (written !== LINE) {
    fail("read-back mismatch: entry.txt does not hold the line");
  }
  console.log(`wrote ${LINE.length} chars to ${target}`);
}

main();
