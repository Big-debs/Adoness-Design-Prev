(() => {
  const frame = document.querySelector('#galleryEntrance');
  if (!frame || typeof frame.showModal !== 'function') return;
  const surface = frame.querySelector('.entrance-film');
  const enter = frame.querySelector('#enterGallery');
  const toggle = frame.querySelector('#toggleEntranceMotion');
  let replay;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 767px), (max-width: 950px) and (hover: none) and (pointer: coarse)');
  let current;

  function finish(instant = false) {
    const run = current;
    if (!run || run.finished) return;
    run.finished = true;
    clearTimeout(run.start);
    run.video?.pause();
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
    if (mobile.matches || current || (!manual && location.hash)) return;
    const run = {manual};
    current = run;
    const name = 'portal-desktop-full';
    const poster = document.createElement('img');
    poster.alt = '';
    poster.className = 'entrance-poster';
    poster.fetchPriority = 'high';
    surface.replaceChildren(poster);
    poster.src = 'media/films/' + name + '.webp';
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
    film.autoplay = true;
    film.loop = true;
    film.preload = 'auto';
    const valid = () => current === run && !run.finished && run.video === film;
    const fallback = () => { if (valid()) keepStill(run); };
    film.addEventListener('playing', () => {
      if (!valid()) return;
        film.classList.add('playing');
      toggle.hidden = false;
      toggle.textContent = 'Pause animation';
    });
    film.addEventListener('error', fallback, {once:true});
    const offerPlay = () => {
      if (!valid()) return;
      toggle.hidden = false;
      toggle.textContent = 'Play animation';
    };
    surface.append(film);
    film.src = 'media/films/' + name + '.mp4';
    film.play().catch(offerPlay);
  }

  enter.addEventListener('click', () => finish());
  toggle.addEventListener('click', () => {
    const film = current?.video;
    if (!film || current.finished) return;
    if (film.paused) {
      film.play().catch(() => { if (current?.video === film) keepStill(current); });
    } else {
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
    if (replay) { replay.hidden = mobile.matches; replay.addEventListener('click', () => open(true)); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',bindReplay,{once:true});
  else bindReplay();
  window.addEventListener('hashchange', () => { if (location.hash) finish(true); });
  reduced.addEventListener('change', () => { if (reduced.matches && current) keepStill(current); });
  mobile.addEventListener('change', () => {
    if (replay) replay.hidden = mobile.matches;
    if (mobile.matches) finish(true);
  });
  if (!location.hash) open();
})();
