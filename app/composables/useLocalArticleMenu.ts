import { defineAsyncComponent } from 'vue'
import type { BlogArticle } from '~/utils/articles'

type MenuArticle = Pick<BlogArticle, 'slug' | 'title'>

export function useLocalArticleMenu() {
  const isLocalEditor = useLocalArticleAccess()
  // 每页只挂载一个菜单。生产构建不引入菜单组件，公开链接也不绑定右键监听。
  const ArticleMenu = import.meta.dev && isLocalEditor
    ? defineAsyncComponent(() => import('~/components/LocalArticleMenu.vue'))
    : null
  const menu = shallowRef<{ open: (event: MouseEvent, article: MenuArticle) => void }>()
  function menuBindings(article: MenuArticle) {
    if (!isLocalEditor) return {}
    return { onContextmenu: (event: MouseEvent) => menu.value?.open(event, article) }
  }
  return { isLocalEditor, ArticleMenu, menu, menuBindings }
}
