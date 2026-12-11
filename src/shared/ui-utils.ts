/** 与 UI 相关的轻量工具（不依赖 React，SW 也可安全引用）。 */

/** 站点 favicon 地址（MV3 chrome://favicon 替代方案，需 "favicon" 权限）。 */
export function faviconUrl(url: string | undefined, size = 32): string {
  if (!url) return ''
  try {
    return chrome.runtime.getURL(
      `_favicon/?pageUrl=${encodeURIComponent(url)}&size=${size}`
    )
  } catch {
    return ''
  }
}

/** 站点自己的 favicon 作为 Chrome favicon 服务不可用时的第二候选。 */
export function websiteFaviconUrl(url: string | undefined): string {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
    return `${parsed.origin}/favicon.ico`
  } catch {
    return ''
  }
}

/** 返回真实网站图标候选，优先使用 Chrome 的 favicon 服务。 */
export function faviconSources(url: string | undefined, size = 32): string[] {
  const sources = [faviconUrl(url, size)]
  const direct = websiteFaviconUrl(url)
  if (direct && !sources.includes(direct)) sources.push(direct)
  return sources.filter(Boolean)
}

/** manifest 中声明的扩展图标路径，按尺寸从大到小排列。 */
function manifestIconPaths(): string[] {
  try {
    const manifest = chrome.runtime.getManifest()
    const entries: { size: number; path: string }[] = []
    const collect = (icons: Record<string, string> | undefined): void => {
      if (!icons) return
      for (const [size, path] of Object.entries(icons)) {
        if (typeof path === 'string' && path) {
          entries.push({ size: Number(size) || 0, path })
        }
      }
    }
    collect(manifest.action?.default_icon as Record<string, string> | undefined)
    collect(manifest.icons as Record<string, string> | undefined)
    entries.sort((a, b) => b.size - a.size)
    return [...new Set(entries.map((entry) => entry.path))]
  } catch {
    return []
  }
}

/**
 * Linkscape 图形标识候选地址。
 *
 * 直接使用 manifest 中声明的工具栏图标，保证设置页、管理页、弹窗和面板
 * 与浏览器工具栏显示的是同一个图标；用户替换图标后无需再同步品牌图。
 */
export function logoUrls(): string[] {
  const urls: string[] = []
  for (const path of manifestIconPaths()) {
    try {
      urls.push(chrome.runtime.getURL(path))
    } catch {
      /* 忽略非法路径 */
    }
  }
  if (urls.length === 0) {
    try {
      urls.push(chrome.runtime.getURL('icons/icon128.png'))
    } catch {
      /* 忽略 */
    }
  }
  return urls
}

/** 首选图形标识地址。 */
export function logoUrl(): string {
  return logoUrls()[0] ?? ''
}

/** 时间戳 -> 显示用日期。 */
export function formatDate(ts: number | undefined): string {
  if (!ts) return ''
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 网址 -> 主机名（用于副标题展示）。 */
export function urlHost(url: string | undefined): string {
  if (!url) return ''
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

/** 转义正则特殊字符。 */
export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
