import { createHash } from 'node:crypto'
import { link, lstat, open, readFile, readdir, realpath, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { createError, defineEventHandler, getMethod } from 'h3'
import { isNode, LineCounter, parseDocument } from 'yaml'
import { z } from 'zod'
import { isSourcePage, noteMonthPattern, type PageSource, type SourcePage } from '../shared/pageSource'
import { resolveConfigLocale } from '../shared/contentLocale'
import { readLocalRequest } from './localRequest'
import { configSchemas, monthlyNotesSchema } from './sourceSchema'

const conflict = () => createError({ statusCode: 409, message: '文件已变化或正在写入' })
const forbidden = () => createError({ statusCode: 403, message: '内容目录或文件已变更' })
const invalid = () => createError({ statusCode: 400, message: '页面、语言、月份或文件版本无效' })

function validateSource(page: SourcePage, name: string, source: string, english: boolean) {
  const lines = new LineCounter()
  const doc = parseDocument(source, { lineCounter: lines })
  if (doc.errors[0]) throw createError({ statusCode: 422, message: doc.errors[0].message })
  const schema = page === 'notes' ? monthlyNotesSchema(name, english) : configSchemas[page]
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

async function saveSource(path: string, revision: string | null, source: string) {
  const current = await readSnapshot(path)
  if ((current?.revision ?? null) !== revision) throw conflict()
  // 文本框统一使用 LF，落盘时还原原文件的换行与 BOM，不重新格式化 YAML。
  const eol = current?.raw.includes('\r\n') ? '\r\n' : '\n'
  const bom = current?.raw.startsWith('\uFEFF') ? '\uFEFF' : ''
  const next = bom + source.replace(/\r\n?|\n/g, eol)

  // 独占同目录临时文件，写完再复核版本。新月份用硬链接首次发布，不能覆盖并发创建的文件。
  const temp = path + '.editing'
  const handle = await open(temp, 'wx', current?.mode).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'EEXIST') throw conflict()
    throw error
  })
  let replaced = false
  try {
    try {
      await handle.writeFile(next, 'utf8')
      await handle.sync()
    } finally { await handle.close() }
    if (current) {
      if ((await readSnapshot(path))?.revision !== revision) throw conflict()
      await rename(temp, path)
      replaced = true
    } else {
      await link(temp, path).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'EEXIST') throw conflict()
        throw error
      })
    }
  } finally {
    if (!replaced) await unlink(temp)
  }
  // 自动创建空月份后编辑器会继续写作。返回本次落盘字节的版本，后续保存仍能检测外部改动。
  return createHash('sha256').update(next).digest('hex')
}

export default defineEventHandler(async event => {
  const writing = getMethod(event) === 'PUT'
  const input = await readLocalRequest(event, ['POST', 'PUT'], writing ? undefined : 4096)
  const { page, month, revision, source } = input
  if (!isSourcePage(page)) throw invalid()
  const notes = page === 'notes'
  const locale = resolveConfigLocale(input.locale)
  // 配置必须明确指定受支持的语言，禁止未知语言回退写入中文文件。月份文件不按语言拆分。
  if (!locale && (!notes || input.locale !== undefined)) throw invalid()
  if (month !== undefined && (!notes || typeof month !== 'string' || !noteMonthPattern.test(month))) throw invalid()
  if (writing && notes && !month) throw invalid()

  const root = join(process.cwd(), 'app', 'content')
  const directory = notes ? join(root, 'notes') : join(root, 'config', page)
  if (await realpath(directory) !== directory) throw forbidden()
  // 不接受前端路径。读碎碎念时默认打开最新的文件，也列出内容为空的月份。
  const months = notes && !writing
    ? (await readdir(directory, { withFileTypes: true }))
        .filter(entry => entry.isFile() && entry.name.endsWith('.yaml'))
        .map(entry => entry.name.slice(0, -5)).filter(name => noteMonthPattern.test(name)).sort().reverse()
    : []
  const name = notes ? month ?? months[0] : locale
  if (!name) return { months, revision: null, source: '' } satisfies PageSource
  const path = join(directory, name + '.yaml')
  if (!writing) {
    const file = await readSnapshot(path)
    if (!file && !notes) throw createError({ statusCode: 404, message: '找不到页面配置' })
    return {
      month: notes ? name : undefined, months, revision: file?.revision ?? null,
      source: file?.raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') ?? ''
    } satisfies PageSource
  }

  if (typeof source !== 'string' || !(notes && revision === null
    || typeof revision === 'string' && /^[a-f0-9]{64}$/.test(revision))) throw invalid()
  validateSource(page, name, source, locale === 'en-US')
  const savedRevision = await saveSource(path, revision, source)
  return { saved: true, revision: savedRevision }
})
