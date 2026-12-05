export const MAP_CONTROL_STACK_TOP_OFFSET = 104;
export const MAP_CONTROL_STACK_SAFE_AREA_GAP = 56;
export const MAP_CONTROL_STACK_RIGHT_INSET = 16;

export function getMapControlStackTopOffset(safeAreaTop: number) {
  return Math.max(MAP_CONTROL_STACK_TOP_OFFSET, safeAreaTop + MAP_CONTROL_STACK_SAFE_AREA_GAP);
}
