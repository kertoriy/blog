<template>
  <img ref="image" :src="sources[current]" :alt="alt" @error="tryNext">
</template>

<script setup lang="ts">
import { bucketCoverAddress } from '#shared/articleCover'
import { resolveArticleCover } from '~/utils/articles'

const { siteConfig } = useBlogContent()
const props = defineProps<{ cover: string, preview?: string, alt: string }>()
const baseURL = useRuntimeConfig().app.baseURL
const defaultCover = resolveArticleCover('', baseURL)
// 首屏 HTML 直接引用本地 WebP，只有加载失败才请求原图，最终回退到站点默认封面。
const sources = computed(() => {
  const original = bucketCoverAddress(props.cover, siteConfig.value.coverDomains) || resolveArticleCover(props.cover, baseURL)
  return [...new Set([props.preview || original, original, defaultCover])]
})
const image = useTemplateRef<HTMLImageElement>('image')
const current = ref(0)

function tryNext() {
  if (current.value + 1 < sources.value.length) current.value++
}

watch(sources, () => { current.value = 0 })
onMounted(() => {
  // 静态 HTML 中的图片可能在 Vue 接管前就已失败。
  if (image.value?.complete && !image.value.naturalWidth) tryNext()
})
</script>
