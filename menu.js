'use strict';

const sideMenu = document.querySelector('#dossier-menu > details');
const phoneLayout = matchMedia('(max-width: 800px)');
function sizeMenu() {
  sideMenu.open = !phoneLayout.matches;
}
sizeMenu();
phoneLayout.addEventListener('change', sizeMenu);

function revealDossierSection(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target || !target.closest('.archive-home main')) return;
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
  const link = event.target.closest('a[href^="#"]');
  if (link) revealDossierSection(link.hash);
});
revealDossierSection(location.hash);
