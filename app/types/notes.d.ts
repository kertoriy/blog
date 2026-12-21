declare module '*.yaml?note-index' {
  const index: import('#shared/notes').NoteItem[]
  export default index
}

declare module '*.yaml?note-body' {
  const bodies: string[]
  export default bodies
}
