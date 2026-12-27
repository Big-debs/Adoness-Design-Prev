(() => {
  const root = document.documentElement;
  const menu = document.querySelector('#menuOverlay');
  const open = document.querySelector('#menuOpenBtn');
  const productsLink = document.querySelector('#productsQuickLink');
  if (menu && open) {
    const products = menu.querySelector('.menu-products');
    const launchMenu = (showProducts = false) => {
      if (menu.open) return;
      if (products) products.open = showProducts;
      menu.showModal();
      menu.scrollTop = 0;
      open.setAttribute('aria-expanded', 'true');
      productsLink?.setAttribute('aria-expanded', 'true');
      root.classList.add('gallery-menu-open');
      if (showProducts) products?.querySelector('summary')?.focus({preventScroll:true});
    };
    open.addEventListener('click', () => launchMenu());
    if (productsLink && products && typeof menu.showModal === 'function') {
      productsLink.setAttribute('aria-controls', menu.id);
      productsLink.setAttribute('aria-haspopup', 'dialog');
      productsLink.setAttribute('aria-expanded', 'false');
      productsLink.addEventListener('click', (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        launchMenu(true);
      });
    }
    menu.querySelector('#menuCloseBtn')?.addEventListener('click', () => menu.close());
    menu.addEventListener('close', () => {
      open.setAttribute('aria-expanded', 'false');
      productsLink?.setAttribute('aria-expanded', 'false');
      root.classList.remove('gallery-menu-open');
    });
    menu.querySelectorAll('[data-menu-link]').forEach(link => link.addEventListener('click', () => {
      menu.close();
      root.classList.remove('gallery-menu-open');
      const item = document.querySelector(link.hash);
      if (!item) return;
      item.setAttribute('tabindex', '-1');
      item.focus({preventScroll:true});
    }));
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const grid = document.querySelector('#archive .collection-grid');
  const shuffle = document.querySelector('#shuffleWorks');
  const pause = document.querySelector('#pauseWorks');
  if (grid && shuffle && pause) {
    const groups = ['clothing', 'collection', 'gift', 'bag'].map(kind =>
      [...document.querySelectorAll('[data-sample="' + kind + '"]')]
    );
    const pick = list => list[Math.floor(Math.random() * list.length)];
    function selection(initial = false) {
      const previous = new Set(initial ? [] : [...grid.querySelectorAll('a')].map(link => link.href));
      const pools = groups.map(group => group.filter(link => !previous.has(link.href)));
      const chosen = pools.map(pick);
      chosen.push(pick(pools[0].filter(link => !chosen.includes(link))));
      chosen.push(pick(pools[3].filter(link => !chosen.includes(link))));
      const cards = [];
      while (chosen.length) {
        const link = chosen.splice(Math.floor(Math.random() * chosen.length), 1)[0];
        const article = document.createElement('article');
        article.className = 'collection-card';
        const anchor = document.createElement('a');
        anchor.href = link.href;
        const image = new Image();
        image.loading = initial ? 'lazy' : 'eager';
        image.decoding = 'async';
        image.fetchPriority = 'low';
        image.alt = '';
        if (initial) image.dataset.preview = link.dataset.photo;
        else image.src = link.dataset.photo;
        const label = document.createElement('span');
        label.textContent = link.textContent;
        anchor.append(image, label);
        article.append(anchor);
        cards.push(article);
      }
      return cards;
    }
    let next;
    function prepare() {
      if (!next) next = selection();
    }
    function refresh() {
      prepare();
      grid.replaceChildren(...next);
      next = null;
    }
    let paused = reduce.matches;
    let timer, warmup;
    let visible = false;
    function schedule() {
      clearTimeout(timer);
      clearTimeout(warmup);
      pause.textContent = paused ? 'Resume rotation' : 'Pause rotation';
      if (paused || !visible || document.hidden) return;
      if (!navigator.connection?.saveData) warmup = setTimeout(prepare, 9000);
      timer = setTimeout(() => {
        if (!grid.matches(':hover, :focus-within')) refresh();
        schedule();
      }, 15000);
    }
    grid.replaceChildren(...selection(true));
    const previews = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      previews.disconnect();
      for (const img of grid.querySelectorAll('[data-preview]')) {
        img.src = img.dataset.preview;
        delete img.dataset.preview;
      }
    }, {rootMargin: '650px 0px'});
    previews.observe(grid);
    shuffle.hidden = pause.hidden = false;
    shuffle.addEventListener('click', () => { refresh(); schedule(); });
    pause.addEventListener('click', () => { paused = !paused; schedule(); });
    reduce.addEventListener('change', () => { paused = reduce.matches; schedule(); });
    document.addEventListener('visibilitychange', schedule);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(grid);
  }
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const cursor = document.querySelector('#customCursor');
  const label = document.querySelector('#cursorLabel');
  let x, y, tx, ty, cursorFrame;
  function updateCursor() {
    x += (tx-x) * .22;
    y += (ty-y) * .22;
    cursor.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
    cursorFrame = Math.abs(tx-x)+Math.abs(ty-y) > .5 ? requestAnimationFrame(updateCursor) : 0;
  }
  window.addEventListener('pointermove', event => {
    if (!cursor || !fine.matches || reduce.matches || event.pointerType !== 'mouse') return;
    tx = event.clientX; ty = event.clientY;
    x ??= tx; y ??= ty;
    const target = event.target.closest('[data-cursor]');
    cursor.classList.toggle('active', !!target);
    if (target && label) label.textContent = target.dataset.cursor;
    if (!cursorFrame) cursorFrame = requestAnimationFrame(updateCursor);
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave', () => {
    cursor?.classList.remove('active');
    if (cursorFrame) { cancelAnimationFrame(cursorFrame); cursorFrame=0; }
    x = y = undefined;
  });

  // Preserve the desktop word reveal without changing accessible names.
  const ripples = new WeakMap();
  document.querySelectorAll('[data-scramble]').forEach(item => {
    item.addEventListener('pointerenter', event => {
      if (!fine.matches || reduce.matches || event.pointerType !== 'mouse' || ripples.has(item)) return;
      const ink = document.createElement('span');
      ink.className = 'letter-ink';
      ink.setAttribute('aria-hidden', 'true');
      const real = item.dataset.scramble;
      const init = performance.now();
      item.append(ink);
      ripples.set(item, ink);
      item.classList.add('letter-revealing');
      function draw(now) {
        const p = Math.min(1, (now-init)/340);
        if (p === 1 || reduce.matches) {
          ink.remove(); item.classList.remove('letter-revealing'); ripples.delete(item);
        } else {
          ink.textContent = Array.from(real, (c,i) => i < p*real.length || c === ' ' ? c : 'XO/✦'[Math.random()*4|0]).join('');
          requestAnimationFrame(draw);
        }
      }
      requestAnimationFrame(draw);
    });
  });
  const stamp = document.querySelector('#rotatingStamp svg');
  let queued = false;
  const renderScroll = () => {
    queued = false;
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty('--scroll', `${max > 0 ? Math.min(1, Math.max(0,scrollY/max))*100 : 0}%`);
    if (stamp) stamp.style.transform = reduce.matches ? '' : `rotate(${scrollY*.075}deg)`;
  };
  function reportScroll() {
    if (!queued) { queued = true; requestAnimationFrame(renderScroll); }
  }
  addEventListener('scroll', reportScroll, {passive:true});
  addEventListener('resize', reportScroll, {passive:true});
  reduce.addEventListener('change', reportScroll);
  reportScroll();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.intersectionRatio >= .18) {
        const item = entry.target;
        if (!reduce.matches) item.classList.add('editorial-arrival');
        observer.unobserve(item);
      }
    }, {threshold:.18});
    document.querySelectorAll('[data-editorial-reveal], .home-story-inner, .craft-diagram').forEach(item => observer.observe(item));
    const ribbon = document.querySelector('.kinetic-marquee');
    if (ribbon) new IntersectionObserver(([entry]) => {
      ribbon.classList.toggle('in-view',entry.isIntersecting);
    }).observe(ribbon);
  }
})();
