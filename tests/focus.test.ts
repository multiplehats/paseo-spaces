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
  const at = (selector: string) => doc.querySelector(selector)!;
  let closes = 0;
  const open = () => giveWayOnFocus(at("#panel"), () => closes++);
  return { doc, window, focus, at, open, closes: () => closes };
}

test("Focus: the menu gives way when something outside it takes focus", () => {
  const { focus, at, open, closes } = setup();
  open();
  focus(at("#command-center"));
  assert.equal(closes(), 1);
  assert.equal(at("#modal").hasAttribute("inert"), true, "the Modal cannot take focus back");
});

test("Focus: focus inside the menu, and the window's own focus, leave it open", () => {
  const { window, focus, at, open, closes } = setup();
  open();
  focus(at("#item"));
  for (const stop of at("#modal").querySelectorAll(".stop")) focus(stop);
  focus(window as unknown as EventTarget);
  assert.equal(closes(), 0);
  assert.equal(at("#modal").hasAttribute("inert"), false);
});

test("Focus: a closed menu stays unfocusable until it opens again", () => {
  const { focus, at, open, closes } = setup();
  const closed = open();
  closed();
  assert.equal(at("#modal").hasAttribute("inert"), true, "the Modal traps focus until it unmounts");
  focus(at("#composer"));
  assert.equal(closes(), 0, "closing removes the listener");
  open();
  assert.equal(at("#modal").hasAttribute("inert"), false);
});

test("Focus: with no element to go by, there is nothing to do", () => {
  assert.doesNotThrow(() => giveWayOnFocus(null, () => assert.fail("closed"))());
});
