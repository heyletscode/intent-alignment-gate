import { sync } from './inject'

let timer: number | undefined
const schedule = () => {
  window.clearTimeout(timer)
  timer = window.setTimeout(sync, 80)
}

function start() {
  sync()
  // Harness is a single-page app: tab bars render late and the URL changes without a reload.
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true })
  window.addEventListener('popstate', schedule)
  const nav = (window as unknown as { navigation?: EventTarget }).navigation
  nav?.addEventListener('navigatesuccess', schedule)
  // Safety net for anything the observers miss.
  window.setInterval(sync, 1000)
}

if (document.body) start()
else document.addEventListener('DOMContentLoaded', start, { once: true })
