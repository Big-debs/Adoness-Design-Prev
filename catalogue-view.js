(() => {
  const links = [...document.querySelectorAll('a[data-view-src]')];
  if (!links.length || !window.HTMLDialogElement) return;
  const modal = document.createElement('dialog');
  modal.className = 'ad-viewer';
  modal.setAttribute('aria-label', 'Product photo');
  modal.innerHTML = `<div class="ad-bar"><span aria-live="polite"></span><button type="button" autofocus>Close ×</button></div>
    <div class="ad-stage"><img alt=""></div>
    <div class="ad-bar"><button type="button" aria-label="Previous photo">‹</button><a>Enquire on WhatsApp</a><button type="button" aria-label="Next photo">›</button></div>`;
  document.body.append(modal);
  const [close,prev,next] = modal.querySelectorAll('button');
  const photo = modal.querySelector('img'), ask = modal.querySelector('a');
  let group, index, start;
  function show(i) {
    index = (i + group.length) % group.length;
    const link = group[index], item = link.closest('article, main') || document;
    const enquiry = link.closest('.ad-card')?.querySelector('.ad-ask') || item.querySelector('a.enquire') || document.querySelector('a[href*="wa.me"]');
    ask.hidden = !enquiry;
    if (enquiry) ask.href = enquiry.href;
    photo.src = link.dataset.viewSrc;
    photo.alt = link.querySelector('img')?.alt || 'Product photo';
    modal.querySelector('span').textContent = 'Photo ' + (index + 1) + ' of ' + group.length;
    prev.hidden = next.hidden = group.length < 2;
  }
  links.forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    const scope = link.closest('article') || document;
    group = links.filter(other => scope.contains(other));
    show(group.indexOf(link));
    modal.showModal();
    document.documentElement.classList.add('ad-viewing');
  }));
  close.onclick = () => modal.close();
  modal.onclose = () => document.documentElement.classList.remove('ad-viewing');
  prev.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  modal.onkeydown = e => {
    if (e.key === 'ArrowLeft') prev.click();
    if (e.key === 'ArrowRight') next.click();
  };
  photo.ontouchstart = e => { start = e.touches.length === 1 ? e.touches[0] : null; };
  photo.ontouchend = e => {
    if (!start || e.touches.length || window.visualViewport?.scale > 1.01) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    if (Math.abs(dx) > Math.max(45,Math.abs(e.changedTouches[0].clientY - start.clientY))) show(index + (dx < 0 ? 1 : -1));
    start = null;
  };
})();
