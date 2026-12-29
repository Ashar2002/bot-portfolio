// The intro backdrop is fixed, but its terminal is inside the first section.
// Scroll restoration can move that section even while smooth scrolling is paused.
document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement
  if (!root.classList.contains('intro-on')) return

  const keepIntroVisible = () => {
    if (scrollY !== 0 && root.classList.contains('intro-on')) {
      window.scrollTo({top: 0, behavior: 'instant'})
    }
  }
  const observer = new MutationObserver(() => {
    if (root.classList.contains('intro-on')) return
    window.removeEventListener('scroll', keepIntroVisible)
    window.removeEventListener('pageshow', keepIntroVisible)
    observer.disconnect()
  })
  observer.observe(root, {attributes: true, attributeFilter: ['class']})
  window.addEventListener('scroll', keepIntroVisible, {passive: true})
  window.addEventListener('pageshow', keepIntroVisible)
  keepIntroVisible()
}, {once: true})

// A local demonstration should never submit the original contact form.
document.addEventListener('submit', event => {
  event.preventDefault()
  event.stopImmediatePropagation()
  const status = document.querySelector('[data-contact-status]')
  if (status) status.textContent = 'Local preview only. No message was sent.'
}, true)

function stayLocal(event) {
  const link = event.target.closest?.('a[href]')
  if (!link || link.origin === location.origin) return
  event.preventDefault()
  event.stopImmediatePropagation()
  let message = document.querySelector('#offline-notice')
  if (!message) {
    message = document.createElement('div')
    message.id = 'offline-notice'
    message.setAttribute('role', 'status')
    message.style.cssText = 'position:fixed;bottom:25px;left:50%;transform:translateX(-50%);z-index:99999;color:white;background:#161615;padding:10px 20px;border-radius:28px;pointer-events:none;width:max-content;max-width:90vw'
    document.body.append(message)
  }
  message.textContent = 'External link disabled in local preview.'
  message.hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { message.hidden = true }, 2400)
}
let noticeTimer
document.addEventListener('click', stayLocal, true)
document.addEventListener('auxclick', stayLocal, true)
