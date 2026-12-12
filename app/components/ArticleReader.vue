<template>
  <div class="min-w-0">
    <!-- 读写模式共用同一正文栏，长代码块在栏内滚动。 -->
    <div :lang="article.lang">
      <slot>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="md-prose" v-html="article.html" />
      </slot>
    </div>

    <section v-if="article.sources.length" class="mt-10 border-t border-border pt-5" aria-labelledby="article-sources">
      <h2 id="article-sources" class="m-0 text-sm font-semibold text-ink">{{ t('article.references') }}</h2>
      <ol :lang="article.lang" class="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-secondary">
        <li v-for="source in article.sources" :key="source.url">
          <a :href="source.url" target="_blank" rel="noopener noreferrer" class="wrap-anywhere underline decoration-border underline-offset-4 hover:text-accent-ink">{{ source.title }}</a>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { BlogArticle } from '~/utils/articles'

defineProps<{ article: BlogArticle }>()
const { t } = useI18n()
</script>

<style>
.md-prose .md-image {
  margin-inline: auto;
  margin-block: 1.5rem;
  display: block;
  height: auto;
  max-width: 100%;
  border-radius: var(--ui-radius-inner);
}

.md-prose .md-gallery {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 24px 0;
}

.md-prose .md-gallery-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.md-prose .md-gallery img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 12px;
}

@container blog-content (width < 480px) {
  .md-prose .md-gallery-3 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.md-prose .md-image-text {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  align-items: center;
  gap: 24px;
  margin: 24px 0;
}

.md-prose .md-image-text-image, .md-prose .md-image-text-empty {
  display: block;
  width: 100%;
  aspect-ratio: 4/3;
  border-radius: 12px;
  object-fit: cover;
}

.md-prose .md-image-text-content {
  min-width: 0;
  overflow-wrap: anywhere;
}

.md-prose .md-image-text-content p {
  margin: 0 0 1em;
}

.md-prose .md-image-text-content p:last-child {
  margin-bottom: 0;
}

@container blog-content (width < 480px) {
  .md-prose .md-image-text {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
</style>
