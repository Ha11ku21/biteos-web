// URLの#名前に合わせて画面を切り替える
const SCREENS = ['home', 'library', 'search', 'work', 'settings', 'f1', 'f2', 'f3', 'fall'];

function showScreen() {
  const name = SCREENS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  document.querySelectorAll('section').forEach(s => s.classList.toggle('active', s.id === name));
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', showScreen);
showScreen();
