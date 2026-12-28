import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Editor } from '@tiptap/vue-3'
import { parseFrontmatter } from '../app/utils/markdown.ts'
import { isArticleDate, padArticleDate } from '../shared/articleDate.ts'

// 裸 Node 没有 Nuxt 别名或 Vue 编译器。无界面测试只执行文档事务，不挂载两个 Vue 节点视图。
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '~/utils/articleCallout') return next(new URL('../app/utils/articleCallout.ts', import.meta.url).href, context)
    if (/^~\/components\/Article(Callout|CodeBlock)View\.vue$/.test(specifier)) {
      return { url: 'data:text/javascript,export default {}', shortCircuit: true }
    }
    return next(specifier, context)
  }
})
const { articleEditorExtensions, parseEditorBody, serializeEditorBody } = await import('../app/utils/articleEditorMarkdown.ts')
hooks.deregister()

// 手输日期只补齐已有的月、日，缺项和不存在的日期都不能写入文件。
assert.equal(padArticleDate('2024-2-9'), '2024-02-09')
assert.equal(padArticleDate('2024--9'), '2024--09')
assert.equal(isArticleDate(padArticleDate('2024-2-29')), true)
for (const date of ['', '202-02-09', '2024--09', '2024-02-', '0000-01-01', '2025-02-29', '2026-04-31', '2026-13-01']) {
  assert.equal(isArticleDate(date), false, date)
}

// 旧分类和标签归入同一列表，保留标签原文。删空后再次读取不应生成默认分类。
const oldMeta = parseFrontmatter('---\ncategory: UI设计 - 前端 - CSS-in-JS\ntags: [前端, "A, B", "X - Y", " UI设计 "]\n---\n正文').meta
assert.deepEqual(oldMeta.tags, ['UI设计', '前端', 'CSS-in-JS', 'A, B', 'X - Y'])
assert.equal('category' in oldMeta, false)
assert.deepEqual(parseFrontmatter('---\ntags: []\n---\n正文').meta.tags, [])
assert.deepEqual(parseFrontmatter('正文').meta.tags, [])

// 无界面运行 Tiptap 的真实文档事务。Vue 适配器只用动画帧通知视图更新。
globalThis.requestAnimationFrame = callback => setImmediate(callback)
const editor = new Editor({
  element: null, extensions: articleEditorExtensions(() => '/api/local/image?key=test.webp'),
  content: { type: 'doc', content: [{ type: 'paragraph' }] }
})

function load(text) {
  const doc = parseEditorBody(editor, text)
  editor.chain().setContent(doc, { emitUpdate: false, errorOnInvalidContent: true }).setMeta('addToHistory', false).run()
  assert.equal(serializeEditorBody(editor), text)
}

try {
  // 标题后的空行曾让整个编辑页进入只读预览。验证能直接写入空行，重新打开后内容仍在。
  load('# 标题\n\n\n\n正文')
  const [heading, blank] = editor.getJSON().content
  assert.equal(heading.type, 'heading')
  assert.equal(blank.type, 'paragraph')
  const pos = editor.state.doc.firstChild.nodeSize + 1
  editor.view.dispatch(editor.state.tr.insertText('新增', pos))
  assert.equal(serializeEditorBody(editor), '# 标题\n\n新增\n\n\n正文')
  load(serializeEditorBody(editor))

  // 修改首段不能改写其他块的内部换行、表格或 Studio 图片标记。
  for (const block of [
    '# 标题\n\n\n\n\n第二段',
    '```css\na {\n\n\n\n}\n```',
    '| 一 | 二 |\n| --- | --- |\n| 1 | 2 |',
    '![测试图片](https://cdn.example.org/covers/article-images/test.webp)',
    '![示例](/test.png)<!-- studio-image-layout:width=80;position=20 -->',
    '<!-- studio-image-text:side=left -->\n<!-- studio-image:00000000-0000-0000-0000-000000000000 -->\n> 配文\n<!-- /studio-image-text -->'
  ]) {
    const text = '开头\n\n' + block + '\n\n结尾'
    load(text)
    editor.view.dispatch(editor.state.tr.insertText('修改', 1))
    assert.equal(serializeEditorBody(editor), '修改' + text)
    load(serializeEditorBody(editor))
  }
  console.log('文章正文编辑、空行与特殊块保存检查通过。')
} finally {
  editor.destroy()
}
