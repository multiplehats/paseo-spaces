/**
 * The switcher's menu is a react-native-web Modal, and a Modal takes focus back whenever it
 * lands outside. Paseo's own overlays (the command center, menus, dialogs) do the same a
 * microtask later. With one of those open as well, each answers the other, the microtask queue
 * never empties, and the app stops responding until it is reloaded. So the menu gives way:
 * once focus goes to anything outside it, the menu can no longer be focused, and it closes.
 *
 * `panel` is any element inside the open menu. Returns what to call when the menu closes.
 */
export function giveWayOnFocus(panel: Element | null | undefined, close: () => void): () => void {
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
    const target = event.target as Partial<Node> | null;
    // The window itself gets focus events too.
    if (typeof target?.nodeType !== "number" || target === doc) return;
    if (root.contains(target as Node)) return;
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
