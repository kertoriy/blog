import { createHash } from 'node:crypto'
import { lstat, open, readFile, realpath, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { createError, defineEventHandler, getMethod } from 'h3'
import { isNode, LineCounter, parseDocument } from 'yaml'
import { z } from 'zod'
import { isSourcePage, type PageSource, type SourcePage } from '../shared/pageSource'
import { resolveConfigLocale } from '../shared/contentLocale'
import { readLocalRequest } from './localRequest'
import { configSchemas, notesSchema } from './sourceSchema'

const conflict = () => createError({ statusCode: 409, message: '文件已变化或正在写入' })
const forbidden = () => createError({ statusCode: 403, message: '内容目录或文件已变更' })
const invalid = () => createError({ statusCode: 400, message: '页面、语言或文件版本无效' })

function validateSource(page: SourcePage, source: string, english: boolean) {
  const lines = new LineCounter()
  const doc = parseDocument(source, { lineCounter: lines })
  if (doc.errors[0]) throw createError({ statusCode: 422, message: doc.errors[0].message })
  const schema = page === 'notes' ? notesSchema(english) : configSchemas[page]
  const result = schema.safeParse(doc.toJS(), {
    error: english ? z.locales.en().localeError : z.locales.zhCN().localeError
  })
  if (result.success) return

  // 配置较长时同时报告字段路径与行号。缺少字段时定位到它的父级。
  const issue = result.error.issues[0]!
  const field = z.core.toDotPath(issue.path)
  const node = doc.getIn(issue.path, true) ?? doc.getIn(issue.path.slice(0, -1), true)
  const line = isNode(node) && node.range ? lines.linePos(node.range[0]).line : undefined
  const position = line && (english ? `Line ${line}` : `第 ${line} 行`)
  throw createError({ statusCode: 422, message: [position, field, issue.message].filter(Boolean).join(' · ') })
}

async function readSnapshot(path: string) {
  const stat = await lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  if (!stat) return null
  // 禁止经过文件链接读写其他位置；版本按磁盘原文计算，换行和注释变化也算冲突。
  if (!stat.isFile() || await realpath(path) !== path) throw forbidden()
  const raw = await readFile(path, 'utf8')
  return { raw, mode: stat.mode, revision: createHash('sha256').update(raw).digest('hex') }
}

async function saveSource(path: string, revision: string, source: string) {
  const current = await readSnapshot(path)
  if (!current || current.revision !== revision) throw conflict()
  // 文本框统一使用 LF，落盘时还原原文件的换行与 BOM，不重新格式化 YAML。
  const eol = current.raw.includes('\r\n') ? '\r\n' : '\n'
  const bom = current.raw.startsWith('\uFEFF') ? '\uFEFF' : ''
  const next = bom + source.replace(/\r\n?|\n/g, eol)

  // 独占同目录临时文件，写完再复核版本，避免覆盖并发保存或外部改动。
  const temp = path + '.editing'
  const handle = await open(temp, 'wx', current.mode).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'EEXIST') throw conflict()
    throw error
  })
  let replaced = false
  try {
    try {
      await handle.writeFile(next, 'utf8')
      await handle.sync()
    } finally { await handle.close() }
    if ((await readSnapshot(path))?.revision !== revision) throw conflict()
    await rename(temp, path)
    replaced = true
  } finally {
    if (!replaced) await unlink(temp)
  }
  // 返回本次落盘字节的版本，继续编辑时仍能检测外部改动。
  return createHash('sha256').update(next).digest('hex')
}

export default defineEventHandler(async event => {
  const writing = getMethod(event) === 'PUT'
  const input = await readLocalRequest(event, ['POST', 'PUT'], writing ? undefined : 4096)
  const { page, revision, source } = input
  // 拒绝旧编辑器的分月请求，避免将单月内容误写到完整时间线。
  if (!isSourcePage(page) || input.month !== undefined) throw invalid()
  const notes = page === 'notes'
  const locale = resolveConfigLocale(input.locale)
  // 其他页面按语言读写配置，碎碎念在所有语言下共用唯一文件。
  if (!locale && (!notes || input.locale !== undefined)) throw invalid()

  const root = join(process.cwd(), 'app', 'content')
  const directory = notes ? join(root, 'notes') : join(root, 'config', page)
  if (await realpath(directory) !== directory) throw forbidden()
  const path = join(directory, notes ? 'notes.yaml' : locale + '.yaml')
  if (!writing) {
    const file = await readSnapshot(path)
    if (!file) throw createError({ statusCode: 404, message: '找不到内容文件' })
    return {
      revision: file.revision, source: file.raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
    } satisfies PageSource
  }

  if (typeof source !== 'string' || typeof revision !== 'string' || !/^[a-f0-9]{64}$/.test(revision)) throw invalid()
  validateSource(page, source, locale === 'en-US')
  const savedRevision = await saveSource(path, revision, source)
  return { saved: true, revision: savedRevision }
})
