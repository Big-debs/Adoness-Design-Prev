(() => {
  const frame = document.querySelector('#galleryEntrance');
  if (!frame || typeof frame.showModal !== 'function') return;
  const surface = frame.querySelector('.entrance-film');
  const enter = frame.querySelector('#enterGallery');
  const toggle = frame.querySelector('#toggleEntranceMotion');
  let replay;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 700px)');
  const key = 'adoness-gallery-entered-v1';
  let current;

  function finish(instant = false) {
    const run = current;
    if (!run || run.finished) return;
    run.finished = true;
    clearTimeout(run.wait);
    clearTimeout(run.start);
    run.video?.pause();
    try { sessionStorage.setItem(key,'1'); } catch {}
    const hide = () => {
      if (current !== run) return;
      frame.close();
      frame.hidden = true;
      surface.replaceChildren();
      current = undefined;
      const anchor = run.manual ? replay : document.querySelector('.hero-title');
      if (!run.manual) anchor?.setAttribute('tabindex', '-1');
      anchor?.focus({preventScroll:true});
    };
    frame.classList.remove('visible');
    if (instant || reduced.matches) hide();
    else setTimeout(hide, 500);
  }

  function keepStill(run) {
    if (current !== run || run.finished) return;
    clearTimeout(run.wait);
    if (run.video) {
      run.video.pause();
      run.video.remove();
      run.video.removeAttribute('src');
      run.video.load();
      run.video = undefined;
      if (document.activeElement === toggle) enter.focus();
      toggle.hidden = true;
    }
  }

  function open(manual = false) {
    if (current || (!manual && location.hash)) return;
    const run = {manual};
    current = run;
    const name = narrow.matches ? 'portal-mobile-full' : 'portal-desktop-full';
    const poster = document.createElement('img');
    poster.alt = '';
    poster.className = 'entrance-poster';
    poster.fetchPriority = 'high';
    surface.replaceChildren(poster);
    poster.src = '/media/films/' + name + '.webp';
    const logo = frame.querySelector('.portal-logo');
    if (logo.dataset.src) { logo.src = logo.dataset.src; delete logo.dataset.src; }
    toggle.hidden = true;
    toggle.textContent = 'Pause animation';
    frame.hidden = false;
    frame.classList.add('visible');
    frame.showModal();

    // Keep the button usable and paint the still before starting a heavier video request.
    const start = () => {
      clearTimeout(run.start);
      if (current !== run || run.finished || run.video || reduced.matches || navigator.connection?.saveData) return;
      playFilm(run, name);
    };
    run.start = setTimeout(start, 550);
    if (poster.decode) poster.decode().then(start, start);
    else poster.addEventListener('load',start,{once:true});
  }

  function playFilm(run, name) {
    const film = document.createElement('video');
    run.video = film;
    film.muted = true;
    film.defaultMuted = true;
    film.playsInline = true;
    film.loop = true;
    film.preload = 'auto';
    const valid = () => current === run && !run.finished && run.video === film;
    const fallback = () => { if (valid()) keepStill(run); };
    film.addEventListener('playing', () => {
      if (!valid()) return;
      clearTimeout(run.wait);
      film.classList.add('playing');
      toggle.hidden = false;
      toggle.textContent = 'Pause animation';
    });
    film.addEventListener('waiting', () => {
      if (!valid() || film.paused) return;
      clearTimeout(run.wait);
      run.wait = setTimeout(fallback, 1800);
    });
    film.addEventListener('error', fallback, {once:true});
    run.wait = setTimeout(fallback, 1800);
    surface.append(film);
    film.src = '/media/films/' + name + '.mp4';
    film.play().catch(fallback);
  }

  enter.addEventListener('click', () => finish());
  toggle.addEventListener('click', () => {
    const film = current?.video;
    if (!film || current.finished) return;
    if (film.paused) {
      film.play().catch(() => { if (current?.video === film) keepStill(current); });
    } else {
      clearTimeout(current.wait);
      film.pause();
      toggle.textContent = 'Play animation';
    }
  });
  frame.addEventListener('cancel', event => {
    event.preventDefault();
    finish(true);
  });
  function bindReplay() {
    replay = document.querySelector('#replayEntrance');
    if (replay) { replay.hidden = false; replay.addEventListener('click', () => open(true)); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',bindReplay,{once:true});
  else bindReplay();
  window.addEventListener('hashchange', () => { if (location.hash) finish(true); });
  reduced.addEventListener('change', () => { if (reduced.matches && current) keepStill(current); });
  let entered = false;
  try { entered = sessionStorage.getItem(key) === '1'; } catch {}
  // This script is inline, immediately after the dialog and before the gallery markup.
  // Without JS the dialog stays hidden and the HTML gallery is still available.
  if (!entered && !location.hash) open();
})();
