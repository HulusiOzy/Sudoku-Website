import { mount } from 'svelte'
import './app.css'
import './lib/board.css'
import App from './App.svelte'
import { warmUp } from './lib/api'
import { patterns } from './lib/patterns'

export default mount(App, { target: document.getElementById('app')! })

// Once the page is up, fetch the boards in the background
void warmUp([...new Set(patterns.flatMap((p) => p.ids))])
