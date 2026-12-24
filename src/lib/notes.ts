interface Snapshot { html: Node[]; line: number; at: number }

/** One box you type in. Markdown turns into formatting as it is typed.
    A line is a div (data-k: h1-h6, li, ol). Formatted text keeps its marks in data-m. */
export class Notes {
  pad: HTMLElement
  back: Snapshot[] = []
  ahead: Snapshot[] = []
  last = ''
  lastAt = 0
  pasting = false

  constructor(pad: HTMLElement) {
    this.pad = pad
    pad.contentEditable = 'true'
    pad.append(this.newLine())
    pad.addEventListener('beforeinput', (e) => this.beforeNote(e as InputEvent))
    pad.addEventListener('input', (e) => { if (!(e as InputEvent).isComposing) this.formatNote(); })
    pad.addEventListener('compositionend', () => this.formatNote())
    pad.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const k = e.key.toLowerCase(), redo = k === 'y' || (k === 'z' && e.shiftKey)
      if (redo || k === 'z') { e.preventDefault(); this.stepNote(redo); }
    })
    pad.addEventListener('mousedown', (e) => {
      if (e.button || e.target !== pad || e.offsetX > pad.clientWidth) return
      e.preventDefault(); pad.focus({ preventScroll: true }); this.caretEnd(pad.lastChild as HTMLElement)
    })
  }
  newLine(k = '', n: string | number = '') {
    const line = document.createElement('div')
    if (k) line.dataset.k = k
    if (n) line.dataset.n = String(n)
    line.append(document.createElement('br'))
    return line
  }
  bare(t: string | null) { return (t ?? '').replace(/\u200b/g, ''); }
  empty(line: Node) { return !this.bare(line.textContent); }
  plain(line: HTMLElement) { delete line.dataset.k; delete line.dataset.n; }
  lineOf(node: Node | null) {
    while (node && node.parentNode !== this.pad) node = node.parentNode
    return node as HTMLElement
  }
  caret(): Range | null {
    const sel = document.getSelection()!
    if (!sel.rangeCount || !this.pad.contains(sel.anchorNode) || !this.pad.contains(sel.focusNode)) return null
    const r = sel.getRangeAt(0).cloneRange(), pad = this.pad
    if (r.endContainer === pad && !r.collapsed) { const l = pad.childNodes[Math.max(0, r.endOffset - 1)]; r.setEnd(l, l.childNodes.length); }
    if (r.startContainer === pad) { const same = r.collapsed; r.setStart(pad.childNodes[Math.min(r.startOffset, pad.childNodes.length - 1)], 0); if (same) r.collapse(true); }
    return r
  }
  setCaret(node: Node, at: number) {
    document.getSelection()!.collapse(node, at)
    const line = this.lineOf(node), pad = this.pad
    if (!line) return
    if (line.offsetTop + line.offsetHeight > pad.scrollTop + pad.clientHeight) pad.scrollTop = line.offsetTop + line.offsetHeight - pad.clientHeight + 10
    else if (line.offsetTop < pad.scrollTop) pad.scrollTop = line.offsetTop - 10
  }
  // A zero-width space after formatted text keeps the next letter out of it.
  caretEnd(line: HTMLElement) {
    this.settle(line)
    if (this.empty(line)) return this.setCaret(line, 0)
    if (line.lastChild!.nodeType !== 3) line.append('\u200b')
    this.setCaret(line.lastChild!, (line.lastChild as Text).length)
  }
  settle(line: HTMLElement) {
    line.querySelectorAll('[data-m]').forEach((el) => { if (this.empty(el)) el.remove(); })
    if (this.empty(line)) line.replaceChildren(document.createElement('br'))
    else line.querySelectorAll('br').forEach((br) => br.remove())
  }
  edge(r: Range, line: Node, end = false) {
    const p = document.createRange()
    p.selectNodeContents(line)
    if (end) p.setStart(r.endContainer, r.endOffset); else p.setEnd(r.startContainer, r.startOffset)
    return !this.bare(p.toString())
  }
  join(a: HTMLElement, b: HTMLElement) {
    this.caretEnd(a)
    const s = document.getSelection()!, node = s.anchorNode!, at = s.anchorOffset, was = this.empty(a)
    if (!this.empty(b)) { if (was) a.replaceChildren(); a.append(...b.childNodes); }
    b.remove(); this.settle(a)
    if (was) this.setCaret(a, 0); else this.setCaret(node, at)
  }
  cut(r: Range) {
    const a = this.lineOf(r.startContainer), b = this.lineOf(r.endContainer)
    if (a === b) {
      r.deleteContents(); this.settle(a)
      if (r.startContainer.isConnected && !this.empty(a)) this.setCaret(r.startContainer, r.startOffset); else this.caretEnd(a)
      return
    }
    const tail = document.createRange()
    tail.selectNodeContents(a); tail.setStart(r.startContainer, r.startOffset); tail.deleteContents()
    tail.selectNodeContents(b); tail.setEnd(r.endContainer, r.endOffset); tail.deleteContents()
    while (a.nextElementSibling && a.nextElementSibling !== b) a.nextElementSibling.remove()
    this.join(a, b)
  }
  split() {
    const r = this.caret()!, line = this.lineOf(r.startContainer), k = line.dataset.k || '', list = k === 'li' || k === 'ol'
    if (list && this.empty(line)) { this.plain(line); return this.setCaret(line, 0); }
    if (this.edge(r, line)) {
      line.before(list ? this.newLine(k, line.dataset.n) : this.newLine())
      if (k === 'ol') line.dataset.n = String(+line.dataset.n! + 1)
      return
    }
    r.setEnd(line, line.childNodes.length)
    const rest = r.extractContents(), next = this.newLine(list ? k : '', k === 'ol' ? +line.dataset.n! + 1 : '')
    next.replaceChildren(rest); this.settle(line); this.settle(next)
    line.after(next)
    const first = next.firstChild!
    this.setCaret(first.nodeType === 3 ? first : next, 0)
  }
  // Formatted text right before the caret: Backspace there gives its marks back.
  markedBefore(r: Range): HTMLElement | null {
    const c = r.startContainer
    let el: Node | null
    if (c instanceof Text) {
      if (c.parentNode !== this.lineOf(c) || this.bare(c.data.slice(0, r.startOffset))) return null
      el = c.previousSibling
    } else el = c.childNodes[r.startOffset - 1]
    while (el instanceof Text && !this.bare(el.data)) el = el.previousSibling
    return el instanceof HTMLElement && el.dataset.m ? el : null
  }
  beforeNote(e: InputEvent) {
    if (e.isComposing) return
    const r = this.caret(), type = e.inputType
    if (!r) return
    const line = this.lineOf(r.startContainer), back = /^delete.*Backward$/.test(type), ahead = /^delete.*Forward$/.test(type)
    this.keepNote(type === 'insertText' && e.data !== ' ' ? 'typing' : type)
    if (/^insert(Paragraph|LineBreak)$/.test(type)) {
      e.preventDefault()
      if (!r.collapsed) this.cut(r)
      this.split()
    } else if (/^insertFrom(Paste|Drop)/.test(type)) {
      e.preventDefault()
      if (!r.collapsed) this.cut(r)
      this.pasteNote(e.dataTransfer?.getData('text/plain') || e.data || '')
    } else if (/^format/.test(type)) e.preventDefault()
    else if (!r.collapsed && (type === 'insertText' || type.startsWith('delete'))) {
      e.preventDefault(); this.cut(r)
      if (type === 'insertText') { this.addText(e.data || ''); this.formatNote(); }
    } else if (r.collapsed && back) {
      const one = type === 'deleteContentBackward', el = one && this.markedBefore(r), c = r.startContainer
      // Rubbing out the last letter after formatted text must not drop the caret into it.
      if (one && !el && c instanceof Text && c.parentNode === line && c.previousSibling instanceof HTMLElement && this.bare(c.data.slice(0, r.startOffset)).length === 1) {
        e.preventDefault()
        c.data = '\u200b' + this.bare(c.data.slice(r.startOffset))
        return this.setCaret(c, 1)
      }
      if (el) {
        e.preventDefault()
        const raw = document.createTextNode(el.dataset.m + el.textContent + el.dataset.m!.slice(1)), after = el.nextSibling
        if (after instanceof Text) after.data = this.bare(after.data)
        el.replaceWith(raw); this.setCaret(raw, raw.length)
      } else if (this.edge(r, line)) {
        e.preventDefault()
        if (line.dataset.k) this.plain(line)
        else if (line.previousSibling) this.join(line.previousSibling as HTMLElement, line)
      }
    } else if (r.collapsed && ahead && this.edge(r, line, true)) {
      e.preventDefault()
      if (line.nextSibling) this.join(line, line.nextSibling as HTMLElement)
    }
  }
  addText(text: string) {
    const r = this.caret()!, line = this.lineOf(r.startContainer), c = r.startContainer
    if (c instanceof Text) {
      const at = r.startOffset
      c.insertData(at, text)
      return this.setCaret(c, at + text.length)
    }
    const node = document.createTextNode(text)
    r.insertNode(node); line.querySelectorAll('br').forEach((br) => br.remove())
    this.setCaret(node, text.length)
  }
  pasteNote(text: string) {
    this.pasting = true
    text.replace(/\r/g, '').split('\n').forEach((t, i) => {
      if (i) { this.split(); this.plain(this.lineOf(this.caret()!.startContainer)); }
      const line = this.lineOf(this.caret()!.startContainer)
      // Feeding it in at each space and closing mark formats it just like typing.
      for (const part of t.split(/(?<=[ `*_~])/)) { if (part) { this.addText(part); this.formatNote(); } }
      if (this.empty(line)) this.settle(line)
    })
    this.pasting = false
  }
  formatNote() {
    const pad = this.pad
    ;[...pad.childNodes].forEach((x) => { if (x.nodeName !== 'DIV') { const line = this.newLine(); x.before(line); if (x.nodeName === 'BR') x.remove(); else line.replaceChildren(x); } })
    if (!pad.firstChild) { pad.append(this.newLine()); this.setCaret(pad.firstChild!, 0); }
    const r = this.caret()
    if (!r || !r.collapsed) return
    const node = r.startContainer, line = this.lineOf(node)
    if (this.empty(line)) { this.settle(line); return this.setCaret(line, 0); }
    if (!(node instanceof Text) || node.parentNode !== line) return
    let at = r.startOffset
    if (node.data.includes('\u200b') && node.length > 1) {
      at = this.bare(node.data.slice(0, at)).length
      node.data = this.bare(node.data); this.setCaret(node, at)
    }
    const before = node.data.slice(0, at)
    const start = !line.dataset.k && node === line.firstChild && before.match(/^(?:(#{1,6})|[-*+]|(\d{1,3})[.)])[ \u00a0]$/)
    if (start) {
      this.keepNote('format')
      line.dataset.k = start[1] ? 'h' + start[1].length : start[2] ? 'ol' : 'li'
      if (start[2]) line.dataset.n = start[2]
      node.deleteData(0, at)
      this.settle(line)
      return this.setCaret(line.firstChild!.nodeType === 3 ? line.firstChild! : line, 0)
    }
    const kinds: [RegExp, string][] = [
      [/()(`)([^`]+)`$/, 'code'],
      [/()(\*\*|__)((?!\s)(?:(?!\2).)*[^\s*_])\2$/, 'b'],
      [/()(~~)((?!\s)[^~]*[^\s~])~~$/, 's'],
      [/(^|[^*])(\*)([^*\s](?:[^*]*[^*\s])?)\*$/, 'i'],
      [/(^|[^\w])(_)([^_\s](?:[^_]*[^_\s])?)_$/, 'i'],
    ]
    for (const [re, tag] of kinds) {
      const m = before.match(re)
      if (!m) continue
      this.keepNote('format')
      const rest = node.splitText(at), el = document.createElement(tag)
      node.data = node.data.slice(0, m.index! + m[1].length)
      el.dataset.m = m[2]; el.textContent = m[3]
      node.after(el)
      rest.insertData(0, '\u200b'); this.setCaret(rest, 1)
      return
    }
  }
  noteNow(): Snapshot {
    const r = this.caret(), line = r && this.lineOf(r.startContainer)
    if (!r || !line) return { html: [...this.pad.childNodes].map((x) => x.cloneNode(true)), line: 0, at: 0 }
    r.collapse(true); r.setStart(line, 0)
    return { html: [...this.pad.childNodes].map((x) => x.cloneNode(true)), line: [...this.pad.childNodes].indexOf(line), at: r.toString().length }
  }
  keepNote(type: string) {
    if (this.pasting) return
    const now = Date.now()
    if (type !== 'typing' || this.last !== 'typing' || now - this.lastAt > 1200) { this.back.push(this.noteNow()); if (this.back.length > 200) this.back.shift(); }
    this.ahead = []; this.last = type; this.lastAt = now
  }
  stepNote(redo: boolean) {
    const [from, to] = redo ? [this.ahead, this.back] : [this.back, this.ahead], was = from.pop()
    if (!was) return
    to.push(this.noteNow()); this.last = ''
    this.pad.replaceChildren(...was.html.map((x) => x.cloneNode(true)))
    const line = this.pad.childNodes[was.line], walk = document.createTreeWalker(line, 4)
    let left = was.at, n: Text | null
    while ((n = walk.nextNode() as Text | null)) { if (left <= n.length) return this.setCaret(n, left); left -= n.length; }
    this.setCaret(line, 0)
  }
}
