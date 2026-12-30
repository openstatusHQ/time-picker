import test from "node:test";
import assert from "node:assert/strict";
import {
  extractInsertedDigits,
  getDateByType,
  setDateByType,
} from "./time-picker-utils.ts";

test("extractInsertedDigits handles Android Chrome insertText digits regardless of caret position", () => {
  assert.equal(extractInsertedDigits("00", "005", "5", "insertText"), "5");
  assert.equal(extractInsertedDigits("12", "512", "5", "insertText"), "5");
  assert.equal(extractInsertedDigits("12", "152", "5", "insertText"), "5");
  // Replacing a full selection with a single digit that appeared in the previous value
  assert.equal(extractInsertedDigits("12", "1", "1", "insertText"), "1");
  assert.equal(extractInsertedDigits("05", "05", "5", "insertText"), "5");
});

test("extractInsertedDigits handles Android Gboard composition buffers and null-data WebViews", () => {
  assert.equal(
    extractInsertedDigits("00", "003", "003", "insertCompositionText"),
    "3"
  );
  assert.equal(
    extractInsertedDigits("03", "503", "503", "insertCompositionText"),
    "5"
  );
  assert.equal(
    extractInsertedDigits("05", "005", "005", "insertCompositionText"),
    "0"
  );
  assert.equal(extractInsertedDigits("11", "111", null, "insertText"), "1");
  assert.equal(extractInsertedDigits("04", "094", null, "insertText"), "9");
  assert.equal(
    extractInsertedDigits("00", "007", undefined, undefined),
    "7"
  );
});

test("extractInsertedDigits ignores Android Backspace, Delete, and non-digit keypad characters", () => {
  assert.equal(
    extractInsertedDigits("14", "1", null, "deleteContentBackward"),
    ""
  );
  assert.equal(
    extractInsertedDigits("14", "4", null, "deleteContentForward"),
    ""
  );
  assert.equal(extractInsertedDigits("14", "", null, "deleteByCut"), "");
  // Fallback when WebView omits inputType on deletion
  assert.equal(extractInsertedDigits("14", "1", null, undefined), "");
  assert.equal(extractInsertedDigits("14", "4", null, undefined), "");
  // Decimal keypad punctuation (., -, ,) and letters
  assert.equal(extractInsertedDigits("14", "14.", ".", "insertText"), "");
  assert.equal(extractInsertedDigits("14", "14-", "-", "insertText"), "");
  assert.equal(extractInsertedDigits("14", "14a", "a", "insertText"), "");
});

test("extractInsertedDigits handles paste and replacement bounded to two digits", () => {
  assert.equal(
    extractInsertedDigits("00", "0014", null, "insertFromPaste"),
    "14"
  );
  assert.equal(
    extractInsertedDigits("12", "14", null, "insertFromPaste"),
    "14"
  );
  assert.equal(
    extractInsertedDigits("12", "14", "14", "insertReplacementText"),
    "14"
  );
  assert.equal(
    extractInsertedDigits("00", "0014:30", "14:30", "insertFromPaste"),
    "14"
  );
  assert.equal(
    extractInsertedDigits("00", "00987654", null, "insertFromPaste"),
    "98"
  );
  assert.equal(
    extractInsertedDigits("12", "12abc", "abc", "insertFromPaste"),
    ""
  );
  assert.equal(
    extractInsertedDigits("12", "12", null, "insertFromPaste"),
    "12"
  );
});

test("extractInsertedDigits integrates cleanly with setDateByType and getDateByType across 24h pickers", () => {
  let date = new Date(2026, 0, 1, 0, 0, 0, 0);

  const h1 = extractInsertedDigits(
    getDateByType(date, "hours"),
    "001",
    "1",
    "insertText"
  );
  date = setDateByType(new Date(date), "0" + h1, "hours");
  assert.equal(getDateByType(date, "hours"), "01");

  const h2 = extractInsertedDigits(
    getDateByType(date, "hours"),
    "014",
    "4",
    "insertText"
  );
  date = setDateByType(
    new Date(date),
    getDateByType(date, "hours").slice(1, 2) + h2,
    "hours"
  );
  assert.equal(getDateByType(date, "hours"), "14");

  const m = extractInsertedDigits(
    getDateByType(date, "minutes"),
    "0045",
    null,
    "insertFromPaste"
  );
  date = setDateByType(new Date(date), m, "minutes");
  assert.equal(getDateByType(date, "minutes"), "45");

  const s = extractInsertedDigits(
    getDateByType(date, "seconds"),
    "0059",
    "59",
    "insertReplacementText"
  );
  date = setDateByType(new Date(date), s, "seconds");
  assert.equal(getDateByType(date, "seconds"), "59");
});

test("extractInsertedDigits integrates cleanly with 12-hour AM and PM updates", () => {
  let date = new Date(2026, 0, 1, 12, 0, 0, 0); // 12:00 PM
  const d1 = extractInsertedDigits(
    getDateByType(date, "12hours"),
    "120",
    "0",
    "insertText"
  );
  date = setDateByType(new Date(date), "0" + d1, "12hours", "PM");
  assert.equal(getDateByType(date, "12hours"), "01");
  assert.equal(date.getHours(), 13);

  const d2 = extractInsertedDigits(
    getDateByType(date, "12hours"),
    "019",
    "9",
    "insertText"
  );
  date = setDateByType(new Date(date), "0" + d2, "12hours", "PM");
  assert.equal(getDateByType(date, "12hours"), "09");
  assert.equal(date.getHours(), 21);

  date = setDateByType(new Date(date), "12", "12hours", "AM");
  assert.equal(getDateByType(date, "12hours"), "12");
  assert.equal(date.getHours(), 0);
});
