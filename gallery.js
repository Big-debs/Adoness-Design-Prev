(() => {
  const all = selector => [...document.querySelectorAll(selector)];
  const bind = (buttons, groups, onChange, prepare) => {
    if (!buttons.length) return;
    buttons[0].parentElement.hidden = false;
    let current = 0, requested = 0, ticket = 0;
    const set = async (i, manual = true) => {
      const next = (i + buttons.length) % buttons.length;
      const id = ++ticket;
      requested = next;
      if (next === current) { onChange?.(current,manual,false); return; }
      const waiting = prepare?.(groups[0][next]);
      if (waiting) {
        const available = await waiting;
        if (id !== ticket) return;
        if (!available) { onChange?.(current,manual,false); return; }
      }
      current = next;
      groups.forEach(group => group.forEach((item, index) => {
        const hide = index !== current;
        if (hide && !item.hidden) item.querySelector('video')?.pause();
        item.hidden = hide;
      }));
      buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === current)));
      onChange?.(current,manual,true);
    };
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => set(index));
      button.addEventListener('keydown', event => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length-1 : (requested + buttons.length + (event.key === 'ArrowRight' ? 1 : -1))%buttons.length;
        set(next); buttons[next].focus();
      });
    });
    return (direction, manual = true) => set(requested + direction, manual);
  };

  function requestPhoto(image) {
    if (!image) return;
    image.loading='eager';
    if (image.dataset.src) {
      image.src=image.dataset.src;
      delete image.dataset.src;
    }
  }

  function waitForPhoto(container) {
    const image=container?.querySelector('img');
    if (!image || (!image.dataset.src && image.complete && image.naturalWidth)) return;
    return new Promise(resolve=>{
      const end=()=>{
        clearTimeout(timer);
        image.removeEventListener('load',end);
        image.removeEventListener('error',end);
        resolve(!!image.naturalWidth);
      };
      const timer=setTimeout(end,8000);
      image.addEventListener('load',end,{once:true});
      image.addEventListener('error',end,{once:true});
      requestPhoto(image);
      if (image.complete && image.naturalWidth) end();
    });
  }

  function bindSwipe(surface, step, onTouch) {
    if (!surface || !step) return;
    let start, suppress = 0;
    function done() { start = undefined; onTouch?.(false); }
    surface.addEventListener('touchstart', event => {
      if (event.touches.length !== 1 || event.target?.closest('video')) { done(); return; }
      const {clientX,clientY} = event.touches[0];
      start = [clientX,clientY]; onTouch?.(true);
    }, {passive:true});
    surface.addEventListener('touchcancel', done, {passive:true});
    surface.addEventListener('touchend', event => {
      if (!start) return;
      const {clientX,clientY} = event.changedTouches[0];
      const dx=clientX-start[0], dy=clientY-start[1];
      done();
      if (Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.4) {
        suppress=Date.now()+450; step(dx<0 ? 1 : -1);
      }
    }, {passive:true});
    surface.addEventListener('click', event => {
      if (Date.now() < suppress && event.detail>0) event.preventDefault();
    }, true);
  }
  bindSwipe(document.querySelector('[data-swipe-views]'), bind(all('[data-view-step]'), [all('[data-view-photo]')], null, waitForPhoto));
  function openOldMotionLink() {
    if (location.hash === '#motion') document.querySelector('[data-turntable-step]')?.click();
  }
  openOldMotionLink();
  window.addEventListener('hashchange',openOldMotionLink);

  const feature = document.querySelector('#featured');
  const stage = document.querySelector('.feature-stage');
  const featurePhotos = all('[data-feature-photo]');
  const pause = document.querySelector('.feature-pause');
  const controls = document.querySelector('.feature-controls');
  if (!feature || !stage || !pause || !controls) return;
  const phrases = all('.hero-phrase-reserve').map(p => p.textContent);
  const typed = document.querySelector('.hero-typed');
  const headline = document.querySelector('.hero-title');
  const entrance = document.querySelector('#galleryEntrance');
  const menu = document.querySelector('#menuOverlay');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const split = matchMedia('(max-width: 1040px)');
  let typeTimer, featureTimer, headlineTimer, activePhrase=0, activeSlide=0;
  let targetPhrase=phrases[0], hovered=false, focussed=false, touching=false;
  let manualPause=false, artVisible=false, titleVisible=false;
  const running = () => !document.hidden && !reduce.matches && !manualPause && !entrance?.open && !menu?.open;

  function cancelTyping() {
    clearTimeout(typeTimer);
    if (typed) { typed.textContent=targetPhrase; typed.classList.remove('typing'); }
  }
  function typePhrase(index) {
    if (!typed || !phrases[index]) return;
    const old=Array.from(typed.textContent), next=Array.from(phrases[index]);
    activePhrase=index; targetPhrase=phrases[index];
    clearTimeout(typeTimer);
    if (reduce.matches || old.join('')===targetPhrase) { cancelTyping(); return; }
    let shared=0;
    while (shared<old.length && shared<next.length && old[shared]===next[shared]) shared++;
    typed.classList.add('typing');
    function write(i) {
      typed.textContent=next.slice(0,i).join('');
      typeTimer=i<next.length ? setTimeout(()=>write(i+1),next[i-1]===' ' ? 63 : 39) : setTimeout(cancelTyping,330);
    }
    function remove(i) {
      typed.textContent=old.slice(0,i).join('');
      typeTimer=i>shared ? setTimeout(()=>remove(i-1),17) : setTimeout(()=>write(shared+1),80);
    }
    remove(old.length);
  }
  function schedule() {
    clearTimeout(featureTimer); clearTimeout(headlineTimer);
    if (!running()) return;
    if (artVisible && !hovered && !focussed && !touching) {
      // Warm only the next slide, after entry and when the visitor can see the stage.
      const index = activeSlide;
      const warm = () => {
        if (activeSlide === index && running() && artVisible && !navigator.connection?.saveData)
          requestPhoto(featurePhotos[(index+1)%featurePhotos.length]?.querySelector('img'));
      };
      const current = featurePhotos[index]?.querySelector('img');
      if (current && !current.complete) current.addEventListener('load', warm, {once:true});
      else warm();
      featureTimer=setTimeout(()=>step(1,false),4000);
    }
    if (split.matches && titleVisible && !artVisible) headlineTimer=setTimeout(()=>{
      typePhrase((activePhrase+1)%phrases.length); schedule();
    },4000);
  }
  const step=bind(all('[data-feature-step]'),[featurePhotos, all('[data-feature-title]')],(index,manual,changed)=>{
    activeSlide=index;
    if (changed && (!split.matches || titleVisible)) typePhrase(index);
    schedule();
  }, waitForPhoto);
  if (!step) return;
  controls.hidden=false;
  function sync() {
    pause.hidden=reduce.matches;
    pause.setAttribute('aria-label',manualPause ? 'Play slideshow' : 'Pause slideshow');
    pause.querySelector('span').textContent=manualPause ? '▶' : 'Ⅱ';
    if (reduce.matches || manualPause) cancelTyping();
    schedule();
  }
  pause.addEventListener('click',()=>{manualPause=!manualPause;sync()});
  stage.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovered=true;schedule()}});
  stage.addEventListener('pointerleave',()=>{hovered=false;schedule()});
  feature.addEventListener('focusin',event=>{focussed=event.target!==pause && event.target.matches(':focus-visible');schedule()});
  feature.addEventListener('focusout',event=>{focussed=!!event.relatedTarget && event.relatedTarget!==pause && feature.contains(event.relatedTarget) && event.relatedTarget.matches(':focus-visible');schedule()});
  feature.addEventListener('pointerdown',()=>{focussed=false;schedule()},{passive:true});
  bindSwipe(stage,step,active=>{touching=active;schedule()});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      artVisible=entry.intersectionRatio>=.25;
      schedule();
    },{threshold:.25}).observe(stage);
    if (headline) new IntersectionObserver(([entry])=>{
      const comingIn=!titleVisible && entry.intersectionRatio>=.45;
      titleVisible=entry.intersectionRatio>=.45;
      if(comingIn && artVisible && activePhrase!==activeSlide) typePhrase(activeSlide);
      schedule();
    },{threshold:.45}).observe(headline);
  } else { artVisible=true;titleVisible=true; }
  document.addEventListener('visibilitychange',schedule);
  reduce.addEventListener('change',sync);
  split.addEventListener('change',schedule);
  for(const dialog of [entrance,menu]) if(dialog) new MutationObserver(schedule).observe(dialog,{attributes:true,attributeFilter:['open','hidden']});
  sync();
})();
