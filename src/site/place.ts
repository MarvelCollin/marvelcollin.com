interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Size {
  width: number;
  height: number;
}

const GAP = 10;
const EDGE = 12;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export function place(anchor: Box, card: Size, view: Size): { left: number; top: number } | null {
  if (anchor.bottom < 0 || anchor.top > view.height) return null;
  const maxLeft = view.width - card.width - EDGE;
  const maxTop = view.height - card.height - EDGE;
  if (maxLeft < EDGE || maxTop < EDGE) return null;
  const above = anchor.top - GAP - card.height;
  const below = anchor.bottom + GAP;
  const left = clamp(anchor.left, EDGE, maxLeft);
  if (above >= EDGE) return { left, top: above };
  if (below <= maxTop) return { left, top: below };
  const top = clamp(anchor.top, EDGE, maxTop);
  const after = anchor.right + GAP;
  const before = anchor.left - GAP - card.width;
  if (after <= maxLeft) return { left: after, top };
  if (before >= EDGE) return { left: before, top };
  return null;
}
