// Only use Buddy's existing reaction channel. It owns sound, captions and cooldowns.
export function connectGuide(react, content) {
  const { projects, titles, skills, jobs } = content
  const selector = [
    'main a[href^="/work/"]', '[data-carousel-mount]', '[data-carousel-open]',
    '[data-carousel-caption]', '[data-dial-item]', '[data-dial-logo]',
    'main [data-guide-line]'
  ].join(',')
  const skillOrder = Object.keys(skills)
  const logos = [...document.querySelectorAll('[data-dial-logo]')]
  const currentSkill = () => skills[skillOrder[logos.findIndex(img => !img.classList.contains('invisible'))]]
  const currentJob = carousel => {
    const count = carousel.querySelector('[data-carousel-count]')?.textContent
    return jobs[Object.keys(jobs)[parseInt(count, 10) - 1]]
  }
  function resolve(el) {
    const carousel = el.closest('[data-glass-carousel]')
    if (carousel) {
      const title = carousel.querySelector('[data-carousel-title]')?.textContent.trim()
      return titles[title] ?? currentJob(carousel)
    }
    if (el.matches('[data-dial-logo]')) return currentSkill()
    return projects[el.closest('a')?.pathname] ?? el.dataset.guideLine ?? skills[el.textContent.trim()]
  }

  let timer, active, last, spokenAt = -Infinity
  const cancel = () => {
    active = null
    clearTimeout(timer)
  }
  function schedule(lookup, delay) {
    clearTimeout(timer)
    const start = performance.now()
    function tryLine() {
      const say = lookup()
      if (!say || (say === last && performance.now()-spokenAt < 10000)) return
      if (react({ say })) {
        last = say
        spokenAt = performance.now()
      } else if (performance.now()-start < 6000) {
        timer = setTimeout(tryLine, 240)
      }
    }
    timer = setTimeout(tryLine, delay)
  }
  function enter(event) {
    const el = event.target.closest?.(selector)
    if (!el || el === active || !resolve(el)) return
    active = el
    schedule(() => resolve(el), 450)
  }
  function leave(event) {
    if (!active?.contains(event.target) || active.contains(event.relatedTarget)) return
    cancel()
  }
  document.addEventListener('pointerover', enter)
  document.addEventListener('focusin', enter)
  document.addEventListener('pointerout', leave)
  document.addEventListener('focusout', leave)
  document.addEventListener('pointerdown', cancel)
  document.addEventListener('visibilitychange', cancel)
  window.addEventListener('site-menu', cancel)
  const observe = (node, callback) => {
    if (node) new MutationObserver(callback).observe(node, { childList:true, subtree:true, characterData:true })
  }
  observe(document.querySelector('[data-dial-detail]'), () => schedule(currentSkill, 400))
  const counter = document.querySelector('[data-carousel-count]')
  if (counter) observe(counter, () => schedule(() => currentJob(counter.closest('[data-glass-carousel]')), 600))
}
