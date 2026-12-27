<template>
  <NodeViewWrapper
    as="div"
    class="md-callout md-callout-editor"
    :class="[`md-callout-${kind}`, { 'is-selected': selected }]"
    :data-callout="kind"
  >
    <div class="md-callout-title" contenteditable="false">
      <span class="md-callout-icon" aria-hidden="true">
        <component :is="kindIcons[kind]" :size="13" />
      </span>
      <input
        type="text"
        class="md-callout-title-input"
        spellcheck="false"
        :value="title"
        :placeholder="t(`editor.callouts.${kind}`)"
        :aria-label="t('editor.calloutTitleHint')"
        @input="onTitleInput"
        @keydown.enter.prevent="onTitleEnter"
        @mousedown.stop
      >
    </div>
    <NodeViewContent class="md-callout-body" />
  </NodeViewWrapper>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { NodeViewContent, NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import { ChevronRight, Info, Lightbulb, OctagonAlert, TriangleAlert } from 'lucide-vue-next'
import { isCalloutKind, type CalloutKind } from '~/utils/articleCallout'

const props = defineProps(nodeViewProps)
const { t } = useI18n()

const TITLE_SYNTAX_RE = /^:{3,}[ \t]*(info|tip|warning|danger|details)(?:[ \t]+(.*))?$/i

const kindIcons: Record<CalloutKind, Component> = {
  info: Info,
  tip: Lightbulb,
  warning: TriangleAlert,
  danger: OctagonAlert,
  details: ChevronRight
}

const kind = computed<CalloutKind>(() => isCalloutKind(props.node.attrs.kind) ? props.node.attrs.kind : 'tip')
const title = computed(() => typeof props.node.attrs.title === 'string' ? props.node.attrs.title : '')

function onTitleInput(event: Event) {
  const value = (event.target as HTMLInputElement).value.replace(/[\r\n]+/g, ' ')
  props.updateAttributes({ title: value })
}

// 标题栏支持直接输入 `:::warning 新标题` 语法切换类型，普通标题回车后跳回正文。
function onTitleEnter(event: KeyboardEvent) {
  const input = event.target as HTMLInputElement
  const match = input.value.trim().match(TITLE_SYNTAX_RE)
  if (match) {
    const nextKind = match[1]!.toLowerCase() as CalloutKind
    const nextTitle = (match[2] ?? '').trim()
    props.updateAttributes({ kind: nextKind, title: nextTitle })
  }
  const pos = props.getPos()
  if (typeof pos !== 'number') return
  const target = Math.min(pos + 2, props.editor.state.doc.content.size)
  props.editor.chain().focus(target).run()
}
</script>

<style>
.md-prose .md-callout-editor.is-selected {
  outline: 2px solid color-mix(in srgb, var(--callout-accent) 45%, transparent);
  outline-offset: 2px;
}

.md-prose .md-callout-title-input {
  min-width: 0;
  flex: 1;
  border: 0;
  background: transparent;
  padding: 0;
  font: inherit;
  color: inherit;
  outline: none;
}

.md-prose .md-callout-title-input::placeholder {
  color: inherit;
  opacity: 0.78;
}

.md-prose .md-callout-editor .md-callout-icon {
  transform: none;
}

.md-prose .md-callout-editor[data-callout="details"] .md-callout-icon {
  transform: rotate(90deg);
}
</style>
