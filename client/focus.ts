/**
 * The menu is a react-native-web Modal, which takes focus back whenever it lands outside.
 * Paseo's own overlays (command center, menus, dialogs) do the same a microtask later, so with
 * both open each answers the other and the app never responds again. The menu gives way
 * instead: once focus goes to anything outside it, it cannot be focused, and it closes.
 * `panel` is any element inside the open menu; the result is for when the menu closes.
 */
export function giveWayOnFocus(panel: Element | null, close: () => void): () => void {
  const doc = panel?.ownerDocument;
  const view = doc?.defaultView;
  if (!panel || !doc || !view) return () => {};
  // All the Modal renders, the stops at either end of its tab order included, is inside one
  // element under <body>.
  let root: Element = panel;
  while (root.parentElement && root.parentElement !== doc.body) root = root.parentElement;
  // The last close left it inert.
  root.removeAttribute("inert");
  const onFocus = (event: Event) => {
    const target = event.target as Node | null;
    // Only an element takes focus from the menu: the window reports its own focus here too.
    if (target?.nodeType !== 1 || root.contains(target)) return;
    // Nothing inert can be focused, so the Modal's attempt to take focus back does nothing.
    root.setAttribute("inert", "");
    close();
  };
  // On the window, so it runs before the Modal's own listener on the document.
  view.addEventListener("focus", onFocus, true);
  return () => {
    view.removeEventListener("focus", onFocus, true);
    // The Modal goes on taking focus back until it unmounts, a render or two after it closes.
    root.setAttribute("inert", "");
  };
}
