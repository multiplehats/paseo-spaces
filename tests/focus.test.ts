import assert from "node:assert/strict";
import test from "node:test";
import { parseHTML } from "linkedom";
import { giveWayOnFocus } from "../client/focus";

// What react-native-web's Modal renders: one element under <body>, holding a focus stop at
// either end and the menu between them.
function setup() {
  const { document, window } = parseHTML(
    `<html><body><textarea id=composer></textarea><input id=command-center>
     <div id=modal><div><div class=stop tabindex=0></div>
       <div><div id=panel><div id=item tabindex=0>Main</div></div></div>
     <div class=stop tabindex=0></div></div></div></body></html>`,
  );
  const doc = document as unknown as Document;
  // linkedom has no capture phase: an event reaches the listeners above its target only when
  // it bubbles. In a browser, focus is captured on the window without bubbling.
  const focus = (target: { dispatchEvent(event: Event): boolean }) =>
    target.dispatchEvent(new window.Event("focus", { bubbles: true }) as unknown as Event);
  const $ = (selector: string) => doc.querySelector(selector)!;
  let closes = 0;
  const open = () => giveWayOnFocus($("#panel"), () => closes++);
  return { window, focus, $, open, closes: () => closes };
}

test("Switcher: the menu gives way when something outside it takes focus", () => {
  const { focus, $, open, closes } = setup();
  open();
  focus($("#command-center"));
  assert.equal(closes(), 1);
  assert.equal($("#modal").hasAttribute("inert"), true, "the Modal cannot take focus back");
});

test("Switcher: focus inside the menu, and the window's own focus, leave it open", () => {
  const { window, focus, $, open, closes } = setup();
  open();
  focus($("#item"));
  for (const stop of $("#modal").querySelectorAll(".stop")) focus(stop);
  focus(window as unknown as EventTarget);
  assert.equal(closes(), 0);
  assert.equal($("#modal").hasAttribute("inert"), false);
});

test("Switcher: a closed menu stays unfocusable until it opens again", () => {
  const { focus, $, open, closes } = setup();
  const stop = open();
  stop();
  assert.equal($("#modal").hasAttribute("inert"), true, "the Modal traps focus until it unmounts");
  focus($("#composer"));
  assert.equal(closes(), 0, "closing removes the listener");
  open();
  assert.equal($("#modal").hasAttribute("inert"), false);
});

test("Switcher: with no menu element to go by, focus is left alone", () => {
  assert.doesNotThrow(() => giveWayOnFocus(null, () => assert.fail("closed"))());
});
