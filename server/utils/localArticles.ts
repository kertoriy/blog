import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto'
import { link, lstat, mkdir, mkdtemp, open, readFile, readdir, realpath, rename, rmdir, unlink } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { createError } from 'h3'
import { isMap, parseDocument } from 'yaml'
import { parseFrontmatter } from '../../app/utils/markdown'

const directory = join(process.cwd(), 'app', 'content', 'articles')
const digest = (text: string) => createHash('sha256').update(text).digest('hex')

// 原文仅随本次编辑保存在页面内存中。签名将它绑定到标识和当前本地进程，
// 取消时不能借由传入任意 Markdown 绕过常规写入校验，也不需要维护历史文件。
const restoreKey = randomBytes(32)
export function signArticleOriginal(slug: string, raw: string) {
  return createHmac('sha256', restoreKey).update(JSON.stringify([slug, raw])).digest('hex')
}

async function lookupArticle(slug: string, ignoreCase = false) {
  // slug 只用于匹配文章。文件名以目录项为准，兼容中文文件名和未填写 slug 的旧稿。
  if (await realpath(directory) !== directory) throw createError({ statusCode: 403, message: '内容目录已变更' })
  let match
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue
    const path = join(directory, entry.name)
    const raw = await readFile(path, 'utf8')
    const { meta, body } = parseFrontmatter(raw)
    const id = meta.slug && meta.slug !== 'untitled' ? meta.slug : basename(entry.name, '.md')
    if (ignoreCase ? slug.toLowerCase() === id.toLowerCase() : slug === id) {
      // 重复标识无法唯一定位文件，不能依赖目录遍历顺序编辑或删除其中一篇。
      if (match) throw createError({ statusCode: 409, message: '多篇文章使用了同一标识，请先检查本地文件' })
      match = { path, filename: entry.name, raw, meta: { ...meta, slug: id }, body, revision: digest(raw) }
    }
  }
  return match
}

export async function findLocalArticle(slug: string) {
  const article = await lookupArticle(slug)
  if (article) return article
  throw createError({ statusCode: 404, message: '找不到这篇文章' })
}

export async function trashLocalArticle(slug: string, revision: string) {
  const article = await findLocalArticle(slug)
  const conflict = () => createError({ statusCode: 409, message: '文章已变化，请刷新后重试' })
  if (article.revision !== revision) throw conflict()

  // 与保存共用同一把文件锁，确认期间有其他操作改过原文时拒绝删除。
  const lockPath = article.path + '.editing'
  const lock = await open(lockPath, 'wx').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'EEXIST') throw conflict()
    throw error
  })
  try {
    const trash = join(directory, '.trash')
    await mkdir(trash, { recursive: true })
    if (await realpath(trash) !== trash || !(await lstat(trash)).isDirectory()) {
      throw createError({ statusCode: 403, message: '回收目录已变更' })
    }
    // 每次使用独立子目录，保留原文件名和字节。同名文章再次删除也不会覆盖旧备份。
    const target = await mkdtemp(join(trash, new Date().toISOString().slice(0, 10) + '-'))
    try {
      if (await realpath(article.path) !== article.path || !(await lstat(article.path)).isFile()
        || digest(await readFile(article.path, 'utf8')) !== revision) throw conflict()
      await rename(article.path, join(target, basename(article.path)))
    } catch (error) {
      await rmdir(target).catch(() => {})
      throw error
    }
  } finally {
    await lock.close()
    await unlink(lockPath)
  }
  return { slug }
}

export async function createLocalArticle(slug: string, content: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug === 'new') throw createError({ statusCode: 400, message: '生成的文件名无效' })
  const filename = slug + '.md'
  const duplicate = () => createError({ statusCode: 409, message: '文件名或文章地址已被占用，请重试' })
  if (await lookupArticle(slug, true)) throw duplicate()
  // 先写完暂存文件，再创建指向它的正式文件名。并发新建同一标识时只有一个能成功。
  const temporary = join(directory, randomUUID() + '.creating')
  const handle = await open(temporary, 'wx')
  try {
    try {
      await handle.writeFile(content, 'utf8')
      await handle.sync()
    } finally { await handle.close() }
    await link(temporary, join(directory, filename))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw duplicate()
    throw createError({ statusCode: 500, message: '保存失败，请检查本地内容目录' })
  } finally { await unlink(temporary) }
  return { slug, filename, revision: digest(content) }
}

type ArticleFields = Pick<Awaited<ReturnType<typeof findLocalArticle>>['meta'], 'title' | 'date' | 'summary' | 'cover' | 'tags'>

// 旧分类可长达 80 字，合并后也可能超过 20 项。允许保留或删减这些旧值，新增项仍按标签限制校验。
export function assertArticleTagLimits(tags: string[], previous: string[] = []) {
  const existing = new Set(previous)
  if (tags.some(tag => !existing.has(tag) && (tags.length > 20 || tag.length > 50))) {
    throw createError({ statusCode: 400, message: '最多添加 20 个标签，每个标签最多 50 个字符' })
  }
}

function conflict() {
  return createError({ statusCode: 409, message: '文件已被修改，请保留需要的文字并重新读取原文' })
}

export async function restoreLocalArticle(slug: string, revision: string, raw: string, signature: string) {
  if (signature !== signArticleOriginal(slug, raw)) throw conflict()
  const article = await findLocalArticle(slug)
  // 即便原文可信，另一个标签页也可能在最后一次自动保存后改动了文件。
  if (revision !== article.revision) throw conflict()
  return replaceArticle(article, raw)
}

export async function updateLocalArticle(slug: string, revision: string, fields: ArticleFields, body: string) {
  const article = await findLocalArticle(slug)
  if (revision !== article.revision) throw conflict()
  assertArticleTagLimits(fields.tags, article.meta.tags)
  const { raw } = article
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const header = /^(\uFEFF?\s*?---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/.exec(raw)
  let prefix = header?.[0] ?? ''
  const changed = (Object.keys(fields) as (keyof ArticleFields)[]).filter(k =>
    JSON.stringify(fields[k]) !== JSON.stringify(article.meta[k]))
  if (changed.length) {
    // 只修改作者编辑过的字段，保留 YAML 注释、Studio 扩展字段及手工设定的阅读时长。
    const doc = parseDocument(header?.[2] || '{}')
    if (doc.errors.length || !isMap(doc.contents)) throw createError({ statusCode: 422, message: '请先修复原文件中的 Frontmatter' })
    // 仅在标签被改动时迁移旧分类。保留原分类会让已删除的标签在下次读取时重新出现。
    if (changed.includes('tags') && typeof doc.get('category') === 'string') doc.delete('category')
    for (const key of changed) doc.set(key, fields[key])
    prefix = (header?.[1] ?? '---' + eol) + doc.toString().trimEnd().replace(/\n/g, eol) + eol + '---' + eol
  }
  const originalBody = raw.slice(header?.[0].length ?? 0)
  const nextBody = body === article.body ? originalBody : body.replace(/\r\n?/g, '\n').replace(/\n/g, eol) + (body.endsWith('\n') ? '' : eol)
  return replaceArticle(article, prefix + nextBody)
}

async function replaceArticle(article: Awaited<ReturnType<typeof findLocalArticle>>, next: string) {
  const { path, filename, raw, revision, meta: { slug } } = article
  if (next === raw) return { slug, filename, revision }

  // 同一原文件使用独占暂存文件。完整写入后复核版本，再原子替换，失败时保留原件。
  const temporary = path + '.editing'
  const stat = await lstat(path)
  if (!stat.isFile()) throw conflict()
  const handle = await open(temporary, 'wx', stat.mode).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'EEXIST') throw conflict()
    throw error
  })
  let replaced = false
  try {
    try {
      await handle.writeFile(next, 'utf8')
      await handle.sync()
    } finally { await handle.close() }
    if (await realpath(path) !== path || digest(await readFile(path, 'utf8')) !== revision) throw conflict()
    await rename(temporary, path)
    replaced = true
  } finally {
    if (!replaced) await unlink(temporary)
  }
  return { slug, filename, revision: digest(next) }
}
