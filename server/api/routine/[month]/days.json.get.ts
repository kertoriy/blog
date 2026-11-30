export default defineEventHandler(async event => {
  const month = getRouterParam(event, 'month') ?? ''
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw createError({ statusCode: 404 })
  const feed = await readRoutineFeed()
  return feed.months[month] ?? {}
})
