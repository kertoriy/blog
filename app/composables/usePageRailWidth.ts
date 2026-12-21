import { railWidthCss } from '~/utils/railWidth'

// 两个下拉框和源码按钮共用一行，阅读模式也保留相同下限，进入编辑时不挤动正文。
const minRem = 19

export function usePageRailWidth() {
  const route = useRoute()
  // 工作区和移入右栏的控件共享当前页的比例。路由名包含语言，且 /sites 与 /sites/ 对应同一页。
  const widths = useState<Record<string, number | null>>('page-rail-widths', () => ({}))
  const ratio = computed({
    get: () => widths.value[String(route.name)] ?? null,
    set: (value: number | null) => { widths.value[String(route.name)] = value }
  })
  // 默认值由各页 CSS 决定，复位时移除工作区上的自定义宽度。
  const width = computed(() => railWidthCss(ratio.value, minRem))
  return { ratio, width, minRem }
}
