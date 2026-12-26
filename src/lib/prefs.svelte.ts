import { randomName } from './names'

/** Local player preferences, persisted only on this device. */
const KEY = 'prefs'
export const MAX_NAME = 16

export function cleanName(raw: string): string {
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME)
}

interface Stored {
  highlight?: boolean
  autoClear?: boolean
  name?: string
}

function read(): Stored {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Stored } catch { return {} }
}

class Prefs {
  highlight = $state(true)
  autoClear = $state(true)
  name = $state('')

  constructor() {
    const s = read()
    if (typeof s.highlight === 'boolean') this.highlight = s.highlight
    if (typeof s.autoClear === 'boolean') this.autoClear = s.autoClear
    if (typeof s.name === 'string') this.name = cleanName(s.name)
    if (!this.name) this.setName('')
  }

  private save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ highlight: this.highlight, autoClear: this.autoClear, name: this.name }))
    } catch { /* fine without */ }
  }

  setHighlight(on: boolean) { this.highlight = on; this.save() }
  setAutoClear(on: boolean) { this.autoClear = on; this.save() }
  /** Left empty, you get a random one */
  setName(raw: string) { this.name = cleanName(raw) || randomName(MAX_NAME); this.save() }
}

export const prefs = new Prefs()
