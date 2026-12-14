'use strict';

const menuToggle = document.getElementById('toggle-dossier-menu');
const dossierMenu = document.getElementById('dossier-menu');
const menuIcon = menuToggle.querySelector('span');
const phoneLayout = matchMedia('(max-width: 800px)');
const menuPreference = 'mcase-menu-open';
const mobileBar = document.createElement('div');
mobileBar.id = 'mobile-menu-bar';
mobileBar.textContent = 'MCase Compact · Медицинско досие';
const menuScrim = document.createElement('div');
menuScrim.id = 'mobile-menu-scrim';
menuScrim.hidden = true;
menuScrim.setAttribute('aria-hidden', 'true');
document.body.prepend(mobileBar, menuScrim);
menuScrim.addEventListener('click', () => { setMenuOpen(false); menuToggle.focus(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && phoneLayout.matches && !dossierMenu.inert) {
    setMenuOpen(false); menuToggle.focus();
  }
});
dossierMenu.addEventListener('click', event => {
  if (phoneLayout.matches && event.target.closest('a[href]')) setMenuOpen(false);
});


function setMenuOpen(open) {
  const label = open ? 'Прибери менюто' : 'Отвори менюто';
  document.body.classList.toggle('dossier-menu-closed', !open);
  dossierMenu.inert = !open;
  menuScrim.hidden = !open || !phoneLayout.matches;
  menuIcon.textContent = open ? '×' : '☰';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', label);
  menuToggle.title = label;
}

function syncMenuWithViewport() {
  let saved;
  try { saved = sessionStorage.getItem(menuPreference); } catch {}
  setMenuOpen(phoneLayout.matches ? false : saved !== 'false');
}

menuToggle.hidden = false;
syncMenuWithViewport();
phoneLayout.addEventListener('change', syncMenuWithViewport);
menuToggle.addEventListener('click', () => {
  const open = dossierMenu.inert;
  setMenuOpen(open);
  if (!phoneLayout.matches) {
    try { sessionStorage.setItem(menuPreference, String(open)); } catch {}
  }
});

function revealDossierSection(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target || !target.closest('main')) return;
  let changed = false;
  for (let element = target; element; element = element.parentElement) {
    if (element.matches('details') && !element.open) {
      element.open = true;
      changed = true;
    }
  }
  if (changed) target.scrollIntoView();
}
window.addEventListener('hashchange', () => revealDossierSection(location.hash));
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (link?.hash && link.pathname === location.pathname) revealDossierSection(link.hash);
});
revealDossierSection(location.hash);

// Offer a return to the top when approaching the end of long pages.
const backToTop = document.createElement('button');
backToTop.type = 'button';
backToTop.id = 'back-to-top';
backToTop.className = 'back-to-top';
backToTop.textContent = '↑ Нагоре';
backToTop.setAttribute('aria-label', 'Към началото на страницата');
backToTop.hidden = true;
document.body.append(backToTop);

function updateBackToTop() {
  const root = document.scrollingElement;
  if (!root) return;
  const remaining = root.scrollHeight - root.scrollTop - root.clientHeight;
  backToTop.hidden = phoneLayout.matches ? root.scrollTop < 550 : root.scrollTop < 100 || remaining > Math.max(350, root.clientHeight * .75);
}
window.addEventListener('scroll', updateBackToTop, {passive: true});
window.addEventListener('resize', updateBackToTop);
window.addEventListener('pageshow', updateBackToTop);
if ('ResizeObserver' in window) {
  const pageObserver = new ResizeObserver(updateBackToTop);
  pageObserver.observe(document.body);
}
backToTop.addEventListener('click', () => {
  window.scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
});
updateBackToTop();

function markMobileScrollAreas() {
  const scrollers = document.querySelectorAll('main :is(.scroll,.table-wrap,.ks-scroll,.timeline-table)');
  for (const area of scrollers) {
    const wide = phoneLayout.matches && area.clientWidth > 0 && area.scrollWidth > area.clientWidth + 8;
    area.toggleAttribute('data-mobile-scroll', wide);
    if (wide && !area.hasAttribute('tabindex')) {
      area.tabIndex = 0;
      area.dataset.mobileTabindex = 'true';
      area.setAttribute('aria-label', 'Таблица с хоризонтално превъртане');
    } else if (!wide && area.dataset.mobileTabindex) {
      area.removeAttribute('tabindex');
      area.removeAttribute('aria-label');
      delete area.dataset.mobileTabindex;
    }
  }
}
window.addEventListener('resize', markMobileScrollAreas, {passive:true});
window.addEventListener('pageshow', markMobileScrollAreas);
document.addEventListener('toggle', () => requestAnimationFrame(markMobileScrollAreas), true);
requestAnimationFrame(markMobileScrollAreas);
if ('MutationObserver' in window) {
  let scrollAuditPending = false;
  const scrollAudit = new MutationObserver(() => {
    if (scrollAuditPending || !phoneLayout.matches) return;
    scrollAuditPending = true;
    requestAnimationFrame(() => { scrollAuditPending = false; markMobileScrollAreas(); });
  });
  for (const main of document.querySelectorAll('main')) scrollAudit.observe(main, {childList: true, subtree: true});
}
