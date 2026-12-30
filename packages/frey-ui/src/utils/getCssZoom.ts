// Bounding rectangles include CSS zoom. Layout sizes, scrollTop and CSS
// offsets use local units. Transforms and browser page zoom are independent.
export function getCssZoom(element: HTMLElement): number {
  if (element.currentCSSZoom) return element.currentCSSZoom;

  // WebKit can support CSS zoom without exposing the effective zoom.
  let zoom = 1;
  for (
    let node: HTMLElement | null = element;
    node;
    node = node.parentElement
  ) {
    zoom *= Number(getComputedStyle(node).zoom) || 1;
  }
  return zoom;
}
