import { useEffect } from 'react'

// Elements that fade/slide in as they enter the viewport.
const AUTO_SELECTORS =
  '.reveal, .lesson-block, .guide-stitch, .level-card, .side-card, ' +
  '.hub-card, .home-section, .summary-card, .badge-grid > *, .results, .quiz-card'

// Adds .reveal + .visible transitions to matching elements as they scroll in.
export function useScrollReveal(deps = []) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll(AUTO_SELECTORS))
    els.forEach((el, i) => {
      el.classList.add('reveal')
      // Small stagger so siblings don't all pop at once.
      el.style.transitionDelay = `${(i % 8) * 45}ms`
    })
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible')
            io.unobserve(e.target)
          }
        }),
      { threshold: 0.12 }
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
