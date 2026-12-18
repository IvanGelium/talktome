export function sanitizeAndLinkify(rawHtml: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(rawHtml, 'text/html')

  function cleanNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      const escaped = (node.textContent || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')

      return escaped.replace(
        /(https?:\/\/[^\s<]+)/g,
        '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>',
      )
    }

    if (node.nodeType !== Node.ELEMENT_NODE)
      return ''

    const element = node as HTMLElement
    const tag = element.tagName.toLowerCase()
    const childrenHtml = Array.from(element.childNodes).map(cleanNode).join('')

    if (tag === 'br')
      return '<br>'
    if (tag === 'div' || tag === 'p') {
      return childrenHtml
        ? `<br>${childrenHtml}`
        : ''
    }
    if (tag === 'strong' || tag === 'b')
      return `<strong>${childrenHtml}</strong>`
    if (tag === 'em' || tag === 'i')
      return `<em>${childrenHtml}</em>`
    if (tag === 'code')
      return `<code>${childrenHtml}</code>`

    return childrenHtml
  }

  const result = Array.from(doc.body.childNodes).map(cleanNode).join('')
  return result.replace(/^(<br>)+/, '')
}
