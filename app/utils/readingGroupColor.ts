// 按分组的原始序号取色，筛选后仍保留对应颜色。黄金角用于错开相邻色相。
export function readingGroupColor(index: number) {
  return index === 0 ? 'var(--ui-accent)' : `oklch(70% 0.14 ${(290 - index * 137.5) % 360})`
}
