// 分栏的百分比以正文和右栏共同占用的区域为基准，不含站点导航和外置滚动条。
// CSS 在窗口变化时继续限制栏宽；拖动和键盘使用同样的边界，避免拖到尽头后反向操作有空程。
const maxRatio = 55
const maxRem = 42

export function railWidthCss(ratio: number | null, minRem = 15) {
  if (ratio === null) return undefined
  return `clamp(${minRem}rem, ${ratio}%, min(${maxRatio}%, ${maxRem}rem))`
}

export function railLimits(total: number, minRem: number) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const max = Math.min(total * maxRatio / 100, maxRem * rem)
  return { min: Math.min(minRem * rem, max), max }
}
