// Emoji 一律 100% 不透明,文字維持原本的透明度(2026-11-27 平台負責人 @assung 決定:「不要影響到純文字的透明度,emoji 歸 emoji」)。
//
// 為什麼要包一層:彩色 emoji 沒有自己的顏色,Chrome 會把「文字顏色的透明度」套到 emoji 上。
// DS 的文字色(text-foreground 黑 85%、neutral-8 等)都帶透明度,所以跟文字放在一起的 emoji 也只有 85% 左右,
// 疊在別的東西上會透出底下的內容(push banner 回應確認就是這樣被發現的)。CSS 沒辦法只挑 emoji 的字形設透明度,
// 只能把 emoji 切出來包進自己的元素,讓它的顏色是不透明的;旁邊的文字完全不動。
//
// - 只放 emoji 的元素(回應 chip、快速回應鈕):直接加 EMOJI_GLYPH_CLASS
// - 文字裡可能夾 emoji(訊息、預覽、搜尋結果):<EmojiText>{text}</EmojiText>
// - 已經是 HTML 的(rich text 訊息):emojiHtml(html)
// 樣式在 emoji.css(元件直接 import,Storybook 也吃得到)。同一份也在 ajenchen/workspace 的 @product/platform-ui(apps/platform-ui/src/emoji.tsx)。
import { Fragment, type ReactNode } from 'react'
import './emoji.css'

/** 包住 emoji 的 class:顏色換成同色但不透明(emoji.css) */
export const EMOJI_GLYPH_CLASS = 'emoji-glyph'

// 只認「以彩色 emoji 呈現」的字元:預設就是 emoji 的(👍 🍵)、帶 VS16 的(❤️)、膚色、ZWJ 組合(👩‍💻)、國旗、keycap(1️⃣)。
// ✓ ✕ © ™ 這類預設以文字呈現的符號不算,它們是文字,維持文字的透明度。
const EMOJI_ATOM = String.raw`(?:\p{Regional_Indicator}{2}|[#*0-9]️⃣|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️)\p{Emoji_Modifier}?[\u{E0020}-\u{E007F}]*)`
const EMOJI_RE = new RegExp(String.raw`${EMOJI_ATOM}(?:‍(?:\p{Extended_Pictographic}️?\p{Emoji_Modifier}?))*`, 'gu')

/** 把文字裡的 emoji 包進 EMOJI_GLYPH_CLASS;沒有 emoji 時原樣回傳字串(不多一層元素) */
export function EmojiText({ children }: { children: string }): ReactNode {
  const parts: ReactNode[] = []
  let last = 0
  for (const m of children.matchAll(EMOJI_RE)) {
    const at = m.index ?? 0
    if (at > last) parts.push(children.slice(last, at))
    parts.push(<span key={at} className={EMOJI_GLYPH_CLASS}>{m[0]}</span>)
    last = at + m[0].length
  }
  if (parts.length === 0) return children
  if (last < children.length) parts.push(children.slice(last))
  return <Fragment>{parts}</Fragment>
}

/** HTML 版:只處理標籤之外的文字,標籤與屬性不動 */
export function emojiHtml(html: string): string {
  return html.replace(/(<[^>]*>)|([^<]+)/g, (_m, tag: string | undefined, text: string | undefined) =>
    tag ?? (text ?? '').replace(EMOJI_RE, (e) => `<span class="${EMOJI_GLYPH_CLASS}">${e}</span>`),
  )
}
