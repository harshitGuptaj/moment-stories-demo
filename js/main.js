const glassFilter = `<svg aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs><filter id="liquid-glass" x="-10%" y="-40%" width="120%" height="180%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.007 0.012" numOctaves="2" seed="7" result="noise"/><feGaussianBlur in="noise" stdDeviation="5" result="soft"/><feDisplacementMap in="SourceGraphic" in2="soft" scale="42" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>`;
document.body.insertAdjacentHTML('afterbegin', glassFilter);

const header = document.querySelector('.site-header');
const nav = document.querySelector('.nav');
const toggle = document.querySelector('.nav-toggle');

const onScroll = () => {
  if (!header) return;
  header.classList.toggle('scrolled', window.scrollY > 40 || !header.classList.contains('hero-header'));
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

setInterval(onScroll, 300);

if (toggle && nav) {
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    document.body.classList.toggle('locked', open);
    toggle.setAttribute('aria-expanded', open);
    if (header) header.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false);
  });
}

const hero = document.querySelector('.hero');
if (hero) {
  const trailLayer = document.createElement('div');
  trailLayer.className = 'photo-trail';
  trailLayer.setAttribute('aria-hidden', 'true');
  hero.appendChild(trailLayer);
  const trailSources = Array.from({ length: 12 }, (_, i) => `assets/img/trail/t${i + 1}.webp?v=20261202ag`);
  let trailIndex = 0;
  let lastDrop = 0;
  const dropPhoto = (x, y) => {
    const photo = document.createElement('img');
    photo.className = 'trail-photo';
    photo.alt = '';
    photo.decoding = 'async';
    photo.src = trailSources[trailIndex++ % trailSources.length];
    photo.style.left = `${x}px`;
    photo.style.top = `${y}px`;
    photo.style.setProperty('--rot', `${(Math.random() * 12 - 6).toFixed(1)}deg`);
    trailLayer.appendChild(photo);
    photo.addEventListener('animationend', () => photo.remove(), { once: true });
    setTimeout(() => photo.remove(), 3800);
    while (trailLayer.children.length > 18) trailLayer.firstElementChild.remove();
  };
  const clearTrail = () => {
    if (trailLayer.children.length) trailLayer.replaceChildren();
  };
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    if (window.scrollY > 10) return;
    const now = performance.now();
    if (now - lastDrop < 70) return;
    lastDrop = now;
    const rect = hero.getBoundingClientRect();
    dropPhoto(event.clientX - rect.left, event.clientY - rect.top);
  });
  window.addEventListener('scroll', clearTrail, { passive: true });
}

const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('in'));
}

const safeSrc = (value) => {
  if (typeof value !== 'string') return '';
  return /^(assets\/|data:image\/)/.test(value) ? value : '';
};

const lightbox = document.querySelector('.lightbox');
const lbImage = lightbox ? lightbox.querySelector('img') : null;
const lbCaption = lightbox ? lightbox.querySelector('.lb-cap') : null;
let lightboxItems = [];
let lightboxIndex = 0;

const itemData = (el) => {
  const img = el.querySelector('img');
  return {
    src: el.dataset.src || (img && img.getAttribute('src')) || '',
    alt: (img && img.getAttribute('alt')) || '',
    caption: el.dataset.caption || ''
  };
};

const showLightbox = (index) => {
  if (!lbImage || !lightboxItems.length) return;
  lightboxIndex = (index + lightboxItems.length) % lightboxItems.length;
  const item = lightboxItems[lightboxIndex];
  const src = safeSrc(item.src);
  if (!src) return;
  lbImage.src = src;
  lbImage.alt = String(item.alt).slice(0, 160);
  if (lbCaption) lbCaption.textContent = String(item.caption).slice(0, 120);
};

const openLightbox = (items, index) => {
  if (!lightbox || !items.length) return;
  lightboxItems = items;
  showLightbox(index);
  lightbox.classList.add('open');
  document.body.classList.add('locked');
};

const closeLightbox = () => {
  if (!lightbox) return;
  lightbox.classList.remove('open');
  document.body.classList.remove('locked');
};

if (lightbox) {
  lightbox.querySelector('.lb-close').addEventListener('click', closeLightbox);
  lightbox.querySelector('.lb-prev').addEventListener('click', () => showLightbox(lightboxIndex - 1));
  lightbox.querySelector('.lb-next').addEventListener('click', () => showLightbox(lightboxIndex + 1));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showLightbox(lightboxIndex - 1);
    if (e.key === 'ArrowRight') showLightbox(lightboxIndex + 1);
  });
}

const galleryGrid = document.querySelector('.gallery:not(.gallery--album)');
if (galleryGrid) {
  const gridItems = Array.from(galleryGrid.querySelectorAll('.gallery-item'));
  const gridData = gridItems.map(itemData);
  gridItems.forEach((item, index) => item.addEventListener('click', () => openLightbox(gridData, index)));
}

const albumGallery = document.querySelector('.gallery--album');
if (albumGallery) {
  const sourceData = Array.from(albumGallery.querySelectorAll('.gallery-item')).map((el) => {
    const data = itemData(el);
    data.category = el.dataset.category || '';
    return data;
  }).filter((item) => safeSrc(item.src));

  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const wide = window.matchMedia('(min-width: 901px)');
  const labels = { all: 'The full collection', event: 'Events', portrait: 'Fashion & Portrait', food: 'Food', commercial: 'Commercial' };
  const places = { event: 'On location', portrait: 'Studio', food: 'Table', commercial: 'Set' };
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const perPage = 4;

  albumGallery.innerHTML = `
    <div class="album-shell">
      <div class="album-head">
        <span class="album-kicker">The portfolio</span>
        <span class="album-title">The full collection</span>
        <span class="album-meta"></span>
      </div>
      <div class="album-stage">
        <div class="album-book">
          <div class="album-spread">
            <div class="album-leaf album-leaf--left"></div>
            <div class="album-leaf album-leaf--right"></div>
            <span class="album-spine" aria-hidden="true"></span>
            <button class="album-cover" type="button" aria-label="Open the full portfolio">
              <span class="album-cover-frame">
                <span class="album-cover-eyebrow">Moment Stories</span>
                <strong>The<br>Portfolio</strong>
                <em>Events &middot; Portraits &middot; Food &middot; Brands</em>
                <span class="album-cover-hint">Choose a chapter above</span>
              </span>
            </button>
            <div class="album-chapter" hidden>
              <div class="album-chapter-card">
                <span class="album-chapter-eyebrow">Chapter</span>
                <strong class="album-chapter-title">The full collection</strong>
                <span class="album-chapter-meta"></span>
                <button class="album-chapter-open btn btn--small" type="button">Open chapter</button>
              </div>
            </div>
          </div>
          <div class="album-controls">
            <button class="album-arrow album-prev" type="button" aria-label="Previous page">&lsaquo;</button>
            <span class="album-counter" aria-live="polite">Cover</span>
            <button class="album-arrow album-next" type="button" aria-label="Next page">&rsaquo;</button>
            <button class="album-sound" type="button" aria-pressed="true" aria-label="Mute page sound"><span></span>Sound</button>
          </div>
          <div class="album-progress" aria-hidden="true"><i></i></div>
        </div>
      </div>
    </div>`;

  const book = albumGallery.querySelector('.album-book');
  const spread = albumGallery.querySelector('.album-spread');
  const leftPage = albumGallery.querySelector('.album-leaf--left');
  const rightPage = albumGallery.querySelector('.album-leaf--right');
  const cover = albumGallery.querySelector('.album-cover');
  const prev = albumGallery.querySelector('.album-prev');
  const next = albumGallery.querySelector('.album-next');
  const sound = albumGallery.querySelector('.album-sound');
  const chapter = albumGallery.querySelector('.album-chapter');
  const chapterTitle = albumGallery.querySelector('.album-chapter-title');
  const chapterMeta = albumGallery.querySelector('.album-chapter-meta');
  const chapterOpen = albumGallery.querySelector('.album-chapter-open');
  const counter = albumGallery.querySelector('.album-counter');
  const progress = albumGallery.querySelector('.album-progress i');
  const titleEl = albumGallery.querySelector('.album-title');
  const metaEl = albumGallery.querySelector('.album-meta');
  let activeFilter = 'all';
  let currentList = sourceData;
  let page = 0;
  let units = 1;
  let isOpen = false;
  let isTurning = false;
  let pages = [];
  let audioCtx = null;
  let flipBuffer = null;
  let soundOn = true;
  let swipeStart = null;
  let suppressClick = false;
  try {
    if (window.localStorage.getItem('ms-album-sound') === 'off') soundOn = false;
  } catch (error) {
    soundOn = true;
  }

  const photoHTML = (entry) => {
    const item = entry.item;
    const category = item.category || activeFilter;
    const place = places[category] || 'Archive';
    return `<button class="album-photo" type="button" data-index="${entry.index}" aria-label="Open ${esc(item.caption || item.alt)}"><img src="${safeSrc(item.src)}" alt="${esc(item.alt)}" loading="lazy" decoding="async"><span class="album-photo-meta"><em>${esc(item.caption || labels[category] || labels.all)}</em><span>${esc(place)} &middot; 2024&ndash;26</span></span></button>`;
  };

  const blankPage = (number) => `<div class="album-empty" aria-hidden="true"><span>M</span><em>Moment Stories</em></div><span class="album-page-no">${pad(number)}</span>`;

  const buildPage = (entries, number) => {
    if (!entries || !entries.length) return blankPage(number);
    return `<div class="album-grid">${entries.map(photoHTML).join('')}</div><span class="album-page-no">${pad(number)}</span>`;
  };

  const initAudio = () => {
    if (!audioCtx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      audioCtx = new AudioCtor();
      const rate = audioCtx.sampleRate;
      const length = Math.floor(rate * 0.5);
      flipBuffer = audioCtx.createBuffer(1, length, rate);
      const data = flipBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        const attack = Math.min(1, t * 12);
        const decay = Math.pow(1 - t, 1.5);
        const flutter = 0.72 + Math.random() * 0.28;
        data[i] = (Math.random() * 2 - 1) * attack * decay * flutter;
      }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  };

  const playPageTurn = () => {
    if (!soundOn) return;
    try {
      const ctx = initAudio();
      if (!ctx || !flipBuffer) return;
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = flipBuffer;
      const paper = ctx.createBiquadFilter();
      paper.type = 'bandpass';
      paper.Q.value = 0.75;
      paper.frequency.setValueAtTime(1900, now);
      paper.frequency.exponentialRampToValueAtTime(620, now + 0.42);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      source.connect(paper).connect(gain).connect(ctx.destination);
      source.start(now);
      source.stop(now + 0.48);
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'sine';
      body.frequency.setValueAtTime(115, now);
      body.frequency.exponentialRampToValueAtTime(68, now + 0.14);
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.025, now + 0.018);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      body.connect(bodyGain).connect(ctx.destination);
      body.start(now);
      body.stop(now + 0.19);
    } catch (error) {
      return;
    }
  };

  const syncSound = () => {
    if (!sound) return;
    sound.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    sound.setAttribute('aria-label', soundOn ? 'Mute page sound' : 'Unmute page sound');
    sound.classList.toggle('is-muted', !soundOn);
    sound.innerHTML = `<span></span>${soundOn ? 'Sound on' : 'Sound off'}`;
  };

  const computePages = () => {
    currentList = activeFilter === 'all' ? sourceData : sourceData.filter((item) => item.category === activeFilter);
    pages = [];
    for (let i = 0; i < currentList.length; i += perPage) {
      pages.push(currentList.slice(i, i + perPage).map((item, offset) => ({ item, index: i + offset })));
    }
    units = Math.max(1, wide.matches ? Math.ceil(pages.length / 2) : pages.length);
    page = Math.min(Math.max(page, 0), units - 1);
  };

  const paint = () => {
    if (wide.matches) {
      const leftIndex = page * 2;
      leftPage.innerHTML = buildPage(pages[leftIndex], leftIndex + 1);
      rightPage.innerHTML = buildPage(pages[leftIndex + 1], leftIndex + 2);
    } else {
      leftPage.innerHTML = '';
      rightPage.innerHTML = buildPage(pages[page], page + 1);
    }
    leftPage.inert = !isOpen;
    rightPage.inert = !isOpen;
  };

  const updateChrome = () => {
    const wideMode = wide.matches;
    titleEl.textContent = labels[activeFilter] || labels.all;
    metaEl.textContent = `${currentList.length} photograph${currentList.length === 1 ? '' : 's'}`;
    counter.textContent = isOpen ? `${wideMode ? 'Spread' : 'Page'} ${pad(page + 1)} / ${pad(units)}` : 'Cover';
    prev.disabled = !isOpen || page <= 0 || isTurning;
    next.disabled = !isOpen || page >= units - 1 || isTurning;
    progress.style.transform = `scaleX(${isOpen ? (page + 1) / units : 0})`;
    albumGallery.dataset.open = isOpen ? 'true' : 'false';
    book.classList.toggle('is-turning', isTurning);
  };

  const render = () => {
    computePages();
    paint();
    updateChrome();
  };

  const showChapter = () => {
    if (!chapter) return;
    chapterTitle.textContent = labels[activeFilter] || labels.all;
    chapterMeta.textContent = `${currentList.length} photograph${currentList.length === 1 ? '' : 's'} · Chapter ${pad(filterButtons.findIndex((button) => (button.dataset.filter || 'all') === activeFilter) + 1)}`;
    chapter.hidden = false;
    requestAnimationFrame(() => chapter.classList.add('show'));
    chapterOpen.focus({ preventScroll: true });
  };

  const hideChapter = () => {
    if (!chapter || chapter.hidden) return;
    chapter.classList.remove('show');
    setTimeout(() => {
      if (!chapter.classList.contains('show')) chapter.hidden = true;
    }, 260);
    next.focus({ preventScroll: true });
  };

  const openAlbum = (filter, withChapter = false) => {
    if (isTurning) return;
    const opening = !isOpen;
    if (filter) {
      activeFilter = filter;
      page = 0;
    }
    filterButtons.forEach((button) => button.classList.toggle('active', (button.dataset.filter || 'all') === activeFilter));
    isOpen = true;
    cover.disabled = true;
    render();
    requestAnimationFrame(() => book.classList.add('is-open'));
    if (withChapter) showChapter();
    if (opening) {
      const anchor = document.querySelector('.filters');
      const offset = window.innerHeight < 720 ? 72 : 100;
      const top = (anchor ? anchor.getBoundingClientRect().top : albumGallery.getBoundingClientRect().top) + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const turn = (delta) => {
    if (!isOpen || isTurning) return;
    const target = page + delta;
    if (target < 0 || target >= units) return;
    const wideMode = wide.matches;
    const fromLeft = leftPage.innerHTML;
    const fromRight = rightPage.innerHTML;
    const targetLeftHTML = wideMode ? buildPage(pages[target * 2], target * 2 + 1) : '';
    const targetRightHTML = wideMode ? buildPage(pages[target * 2 + 1], target * 2 + 2) : buildPage(pages[target], target + 1);

    isTurning = true;
    prev.disabled = true;
    next.disabled = true;
    book.classList.add('is-turning');
    page = target;
    playPageTurn();

    const turner = document.createElement('div');
    turner.className = wideMode ? `album-turner album-turner--${delta > 0 ? 'next' : 'prev'}` : 'album-turner album-turner--single';
    const front = document.createElement('div');
    front.className = 'album-turn-face album-turn-face--front';
    front.innerHTML = wideMode ? (delta > 0 ? fromRight : fromLeft) : fromRight;
    const back = document.createElement('div');
    back.className = 'album-turn-face album-turn-face--back';
    back.innerHTML = wideMode ? (delta > 0 ? targetLeftHTML : targetRightHTML) : targetRightHTML;
    turner.append(front, back);
    spread.appendChild(turner);

    if (wideMode) {
      if (delta > 0) rightPage.innerHTML = targetRightHTML;
      else leftPage.innerHTML = targetLeftHTML;
    } else {
      leftPage.innerHTML = '';
      rightPage.innerHTML = targetRightHTML;
    }

    const duration = 780;
    const animation = turner.animate(
      [
        { transform: 'rotateY(0deg)' },
        { transform: `rotateY(${delta > 0 ? -180 : 180}deg)` }
      ],
      { duration, easing: 'cubic-bezier(.34,.02,.2,1)', fill: 'forwards' }
    );

    let committed = false;
    let finished = false;
    let fallback = 0;
    const commitPages = () => {
      if (committed) return;
      committed = true;
      if (wideMode) {
        leftPage.innerHTML = targetLeftHTML;
        rightPage.innerHTML = targetRightHTML;
      }
      updateChrome();
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      commitPages();
      clearTimeout(fallback);
      turner.remove();
      isTurning = false;
      updateChrome();
    };

    if (wideMode) setTimeout(commitPages, duration / 2);
    fallback = setTimeout(finish, duration + 140);
    animation.onfinish = finish;
    animation.oncancel = finish;
  };

  cover.addEventListener('click', () => openAlbum('all'));
  filterButtons.forEach((button) => button.addEventListener('click', () => openAlbum(button.dataset.filter || 'all', true)));
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  chapterOpen.addEventListener('click', hideChapter);

  sound.addEventListener('click', () => {
    soundOn = !soundOn;
    try {
      window.localStorage.setItem('ms-album-sound', soundOn ? 'on' : 'off');
    } catch (error) {
      return;
    }
    if (soundOn) initAudio();
    syncSound();
  });

  spread.addEventListener('pointerdown', (event) => {
    if (!isOpen || isTurning || event.target.closest('.album-chapter')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    swipeStart = { x: event.clientX, y: event.clientY, time: performance.now() };
  });

  spread.addEventListener('pointerup', (event) => {
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    const elapsed = performance.now() - swipeStart.time;
    swipeStart = null;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4 || elapsed > 900) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 450);
    turn(dx < 0 ? 1 : -1);
  });

  spread.addEventListener('pointercancel', () => { swipeStart = null; });

  spread.addEventListener('click', (event) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (isTurning || event.target.closest('.album-chapter')) return;
    const photo = event.target.closest('.album-photo');
    if (!photo) return;
    const index = Number(photo.dataset.index);
    if (Number.isFinite(index)) openLightbox(currentList, index);
  });

  document.addEventListener('keydown', (event) => {
    if (!isOpen || (lightbox && lightbox.classList.contains('open'))) return;
    if (event.key === 'Escape' && chapter && !chapter.hidden) {
      event.preventDefault();
      hideChapter();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    event.preventDefault();
    turn(event.key === 'ArrowLeft' ? -1 : 1);
  });

  wide.addEventListener('change', () => {
    if (isTurning) return;
    page = 0;
    hideChapter();
    render();
  });

  syncSound();
  render();
}
const quoteSlider = document.querySelector('[data-quote-slider]');
if (quoteSlider) {
  const slides = Array.from(quoteSlider.querySelectorAll('.quote-slide'));
  const dots = Array.from(quoteSlider.querySelectorAll('.quote-dot'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let quoteIndex = 0;
  let quoteTimer = null;

  const showQuote = (index) => {
    if (!slides.length) return;
    quoteIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === quoteIndex));
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === quoteIndex);
      dot.setAttribute('aria-selected', i === quoteIndex ? 'true' : 'false');
    });
  };

  const stopQuotes = () => {
    if (quoteTimer) clearInterval(quoteTimer);
    quoteTimer = null;
  };

  const startQuotes = () => {
    stopQuotes();
    if (reduceMotion.matches || slides.length < 2) return;
    quoteTimer = setInterval(() => showQuote(quoteIndex + 1), 6500);
  };

  quoteSlider.querySelector('[data-quote-prev]')?.addEventListener('click', () => {
    showQuote(quoteIndex - 1);
    startQuotes();
  });
  quoteSlider.querySelector('[data-quote-next]')?.addEventListener('click', () => {
    showQuote(quoteIndex + 1);
    startQuotes();
  });
  dots.forEach((dot, index) => dot.addEventListener('click', () => {
    showQuote(index);
    startQuotes();
  }));
  quoteSlider.addEventListener('mouseenter', stopQuotes);
  quoteSlider.addEventListener('mouseleave', startQuotes);
  quoteSlider.addEventListener('focusin', stopQuotes);
  quoteSlider.addEventListener('focusout', startQuotes);
  showQuote(0);
  startQuotes();
}

const filmCards = Array.from(document.querySelectorAll('.film-card'));
const filmLightbox = document.querySelector('.film-lightbox');
if (filmLightbox && filmCards.length) {
  const filmVideo = filmLightbox.querySelector('.fl-video');
  const filmTitle = filmLightbox.querySelector('.fl-title');
  const filmCredits = filmLightbox.querySelector('.fl-credits');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const filmData = filmCards.map((card) => {
    const video = card.querySelector('video');
    const source = video && video.querySelector('source');
    return {
      src: (source && source.getAttribute('src')) || (video && video.getAttribute('src')) || '',
      poster: (video && video.getAttribute('poster')) || '',
      title: (card.querySelector('figcaption') && card.querySelector('figcaption').textContent.trim()) || 'Moment Stories film',
      credits: card.dataset.credits || 'Direction, edit & colour — Moment Stories'
    };
  });
  let filmIndex = 0;
  let lastFocused = null;

  const loadFilm = () => {
    const film = filmData[filmIndex];
    if (!film || !safeSrc(film.src)) return;
    filmVideo.src = film.src;
    if (film.poster) filmVideo.poster = film.poster;
    filmTitle.textContent = film.title;
    filmCredits.textContent = film.credits;
    filmVideo.muted = false;
    filmVideo.currentTime = 0;
    const playing = filmVideo.play();
    if (playing && typeof playing.catch === 'function') playing.catch(() => {});
  };

  const openFilm = (index) => {
    lastFocused = document.activeElement;
    filmIndex = (index + filmData.length) % filmData.length;
    filmLightbox.classList.add('open');
    document.body.classList.add('locked');
    loadFilm();
    filmLightbox.querySelector('.fl-close').focus({ preventScroll: true });
  };

  const closeFilm = () => {
    filmLightbox.classList.remove('open');
    document.body.classList.remove('locked');
    filmVideo.pause();
    filmVideo.removeAttribute('src');
    filmVideo.load();
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus({ preventScroll: true });
  };

  filmCards.forEach((card, index) => {
    const video = card.querySelector('video');
    if (video) {
      video.removeAttribute('controls');
      video.muted = true;
      video.loop = true;
      video.setAttribute('playsinline', '');
    }
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'film-open';
    play.innerHTML = '<span>Play film</span>';
    play.setAttribute('aria-label', `Play ${filmData[index].title}`);
    play.addEventListener('click', () => openFilm(index));
    card.appendChild(play);

    if (!reduceMotion.matches && video) {
      const preview = () => {
        if (filmLightbox.classList.contains('open')) return;
        const attempt = video.play();
        if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
      };
      const stop = () => video.pause();
      card.addEventListener('pointerenter', preview);
      card.addEventListener('pointerleave', stop);
      card.addEventListener('focusin', preview);
      card.addEventListener('focusout', stop);
    }
  });

  filmLightbox.querySelector('.fl-close').addEventListener('click', closeFilm);
  filmLightbox.querySelector('.fl-prev').addEventListener('click', () => {
    filmIndex = (filmIndex - 1 + filmData.length) % filmData.length;
    loadFilm();
  });
  filmLightbox.querySelector('.fl-next').addEventListener('click', () => {
    filmIndex = (filmIndex + 1) % filmData.length;
    loadFilm();
  });
  filmLightbox.addEventListener('click', (event) => {
    if (event.target === filmLightbox) closeFilm();
  });
  document.addEventListener('keydown', (event) => {
    if (!filmLightbox.classList.contains('open')) return;
    if (event.key === 'Escape') closeFilm();
    if (event.key === 'ArrowLeft') {
      filmIndex = (filmIndex - 1 + filmData.length) % filmData.length;
      loadFilm();
    }
    if (event.key === 'ArrowRight') {
      filmIndex = (filmIndex + 1) % filmData.length;
      loadFilm();
    }
  });
}

const isBooking = new URLSearchParams(window.location.search).get('intent') === 'book';

if (isBooking) {
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setText('page-eyebrow', 'Availability');
  setText('page-title', 'Book your date.');
  setText('page-intro', "Send us your date and we'll confirm availability within 24 hours.");
  setText('form-eyebrow', 'Your booking');
  setText('form-title', 'Reserve your date.');
  setText('package-label', 'What are you booking?');
  setText('message-label', 'Anything we should know?');
  setText('submit-btn', 'Check availability');
  const message = document.getElementById('message');
  if (message) message.placeholder = 'Venue, timings, guest count, anything we should know...';
  const dateInput = document.getElementById('date');
  if (dateInput) {
    dateInput.required = true;
    if (window.innerWidth > 900) setTimeout(() => dateInput.focus({ preventScroll: true }), 500);
  }
  const switchLink = document.getElementById('mode-switch');
  if (switchLink) switchLink.hidden = false;
  document.title = 'Book a Date | Moment Stories Photography';
}

const form = document.querySelector('#enquiry-form');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const v = (id) => (document.getElementById(id)?.value || '').trim().slice(0, 200);
    const body = [
      'Name: ' + v('name'),
      'Email: ' + v('email'),
      'Phone: ' + v('phone'),
      'Event date: ' + (v('date') || 'Not decided'),
      'Package: ' + (v('package') || 'Not decided'),
      '',
      v('message')
    ].join('\n').slice(0, 4000);
    const msg = document.querySelector('.form-msg');
    const showMessage = (text) => {
      if (!msg) return;
      msg.textContent = text;
      msg.classList.add('show');
    };
    const mailto = () => {
      window.location.href = 'mailto:mail-momentstories.in@gmail.com?subject=' + encodeURIComponent((isBooking ? 'Date request from ' : 'Photography enquiry from ') + v('name')) + '&body=' + encodeURIComponent(body);
      showMessage(isBooking
        ? "Your email app will open with the date and details ready to send. We'll confirm availability within 24 hours."
        : 'Your email app will open with the enquiry ready to send. You can also message us on WhatsApp for an instant reply.');
    };
    const success = () => {
      showMessage(isBooking
        ? "Request received. We'll confirm availability within 24 hours."
        : 'Thanks for reaching out. We reply within 24 hours.');
      form.reset();
      form.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const sendToNetlify = () => {
      const payload = new URLSearchParams(new FormData(form));
      payload.set('form-name', 'enquiry');
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: payload.toString()
      }).then((response) => {
        if (!response.ok) { mailto(); return; }
        success();
      }).catch(mailto);
    };
    const db = window.MS_SUPABASE || {};
    const dbUrl = String(db.url || '').trim().replace(/\/+$/, '');
    const dbKey = String(db.publishableKey || db.anonKey || '').trim();
    const databaseReady = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(dbUrl) &&
      dbKey.length > 20 && !/YOUR/i.test(dbKey);
    if (!databaseReady) { sendToNetlify(); return; }
    const values = {
      name: v('name').slice(0, 120),
      email: v('email').slice(0, 180),
      phone: v('phone').slice(0, 40) || null,
      event_date: v('date') || null,
      service: v('package') || null,
      message: v('message').slice(0, 4000),
      source: isBooking ? 'booking' : 'enquiry',
      page: window.location.pathname,
      user_agent: (navigator.userAgent || '').slice(0, 300)
    };
    fetch(dbUrl + '/rest/v1/enquiries', {
      method: 'POST',
      headers: {
        apikey: dbKey,
        ...(dbKey.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + dbKey }),
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify(values)
    }).then((response) => {
      if (!response.ok) throw new Error('Database insert failed');
      success();
    }).catch(sendToNetlify);
  });
}

const waForm = document.querySelector('#enquiry-form');
const waLinks = document.querySelectorAll('[data-wa-prefill]');
if (waForm && waLinks.length) {
  const waPackage = document.getElementById('package');
  const waDate = document.getElementById('date');
  const waName = document.getElementById('name');
  const updateWhatsApp = () => {
    const service = (waPackage && waPackage.value || '').trim();
    const rawDate = (waDate && waDate.value || '').trim();
    const name = (waName && waName.value || '').trim().slice(0, 60);
    let dateLabel = '';
    if (rawDate) {
      const parsed = new Date(`${rawDate}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        dateLabel = parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      }
    }
    let message = 'Hi Moment Stories, I\'d like to enquire about ';
    message += service || 'a shoot';
    if (dateLabel) message += ` on ${dateLabel}`;
    message += '.';
    if (name) message += ` My name is ${name}.`;
    const href = `https://wa.me/917417381057?text=${encodeURIComponent(message.slice(0, 600))}`;
    waLinks.forEach((link) => { link.href = href; });
  };
  ['input', 'change'].forEach((eventName) => waForm.addEventListener(eventName, updateWhatsApp));
  updateWhatsApp();
}

const pond = document.querySelector('.about-pond');
if (pond) {
  const pondCanvas = pond.querySelector('.pond-canvas');
  const pondToggle = pond.querySelector('.pond-motion');
  const pondContext = pondCanvas && pondCanvas.getContext('2d');
  if (pondCanvas && pondContext) {
    const reducePond = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pondEnabled = true;
    let pondPower = reducePond.matches ? 0.65 : 1;
    let pondWidth = 0;
    let pondHeight = 0;
    let pondRipples = [];
    let pondFrame = 0;
    let pondLastRipple = 0;
    let pondLens = null;
    const pondPatch = document.createElement('canvas');
    const pondPatchContext = pondPatch.getContext('2d');

    const clearPond = () => pondContext.clearRect(0, 0, pondWidth, pondHeight);

    const stopPond = () => {
      pondRipples = [];
      pondLens = null;
      if (pondFrame) cancelAnimationFrame(pondFrame);
      pondFrame = 0;
      clearPond();
    };

    const drawPondLens = (now) => {
      if (!pondLens || !pondPatchContext) return false;
      const fade = 1 - (now - pondLens.lastMove) / 900;
      if (fade <= 0) {
        pondLens = null;
        return false;
      }
      const image = pondLens.image;
      const rect = pondLens.rect;
      if (!image.complete || !image.naturalWidth || rect.width < 1 || rect.height < 1) return false;
      const maxRadius = Math.max(70, Math.min(170, Math.min(rect.width, rect.height) * .38));
      const radius = Math.min(maxRadius, pondLens.x - rect.left, rect.right - pondLens.x, pondLens.y - rect.top, rect.bottom - pondLens.y);
      if (radius < 34) return false;

      const size = Math.round(radius * 2);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelSize = Math.round(size * ratio);
      if (pondPatch.width !== pixelSize || pondPatch.height !== pixelSize) {
        pondPatch.width = pixelSize;
        pondPatch.height = pixelSize;
      }
      pondPatchContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      pondPatchContext.clearRect(0, 0, size, size);

      const scale = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
      const cropX = (image.naturalWidth * scale - rect.width) / 2;
      const cropY = (image.naturalHeight * scale - rect.height) / 2;
      const left = pondLens.x - radius;
      const top = pondLens.y - radius;
      const strength = Math.max(0, fade) * pondPower;
      const amp = 11 * strength + 2;
      const phase = now * 0.007;

      for (let y = 0; y < size; y += 2) {
        const screenY = top + y;
        const ny = (screenY - pondLens.y) / radius;
        const falloff = Math.max(0, 1 - Math.abs(ny));
        const sway = Math.sin(ny * 14 - phase) * amp * falloff * falloff;
        const lift = Math.cos(ny * 10 + phase * .9) * amp * .45 * falloff;
        const strip = Math.min(2, size - y);
        const sourceX = (left + sway - rect.left + cropX) / scale;
        const sourceY = (screenY + lift - rect.top + cropY) / scale;
        pondPatchContext.drawImage(image, sourceX, sourceY, size / scale, strip / scale, 0, y, size, strip);
      }

      pondPatchContext.globalCompositeOperation = 'destination-in';
      const mask = pondPatchContext.createRadialGradient(radius, radius, 0, radius, radius, radius);
      mask.addColorStop(0, 'rgba(0,0,0,1)');
      mask.addColorStop(.62, 'rgba(0,0,0,1)');
      mask.addColorStop(1, 'rgba(0,0,0,0)');
      pondPatchContext.fillStyle = mask;
      pondPatchContext.fillRect(0, 0, size, size);
      pondPatchContext.globalCompositeOperation = 'source-over';

      pondContext.drawImage(pondPatch, left, top, size, size);
      return fade > .02;
    };

    const drawPond = (now) => {
      clearPond();
      const lensAlive = drawPondLens(now);
      for (let i = pondRipples.length - 1; i >= 0; i -= 1) {
        const ripple = pondRipples[i];
        const age = now - ripple.born;
        if (age >= ripple.life) {
          pondRipples.splice(i, 1);
          continue;
        }
        const progress = age / ripple.life;
        const eased = 1 - Math.pow(1 - progress, 3);
        const radius = ripple.size + eased * ripple.grow;
        const alpha = Math.pow(1 - progress, 2) * 0.48 * ripple.power * pondPower;
        pondContext.beginPath();
        pondContext.ellipse(ripple.x, ripple.y, radius, radius * 0.58, 0, 0, Math.PI * 2);
        pondContext.strokeStyle = `rgba(128, 96, 58, ${alpha})`;
        pondContext.lineWidth = 1.4;
        pondContext.stroke();
        pondContext.beginPath();
        pondContext.ellipse(ripple.x, ripple.y, radius * 0.68, radius * 0.4, 0, 0, Math.PI * 2);
        pondContext.strokeStyle = `rgba(255, 253, 249, ${alpha * 0.95})`;
        pondContext.lineWidth = 1;
        pondContext.stroke();
      }
      if (pondRipples.length || lensAlive) {
        pondFrame = requestAnimationFrame(drawPond);
      } else {
        pondFrame = 0;
        clearPond();
      }
    };

    const resizePond = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      pondWidth = window.innerWidth;
      pondHeight = window.innerHeight;
      pondCanvas.width = Math.round(pondWidth * ratio);
      pondCanvas.height = Math.round(pondHeight * ratio);
      pondContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      stopPond();
    };

    const addPondRipple = (clientX, clientY, power = 1) => {
      if (!pondEnabled) return;
      if (clientX < -24 || clientY < -24 || clientX > pondWidth + 24 || clientY > pondHeight + 24) return;
      pondRipples.push({
        x: clientX,
        y: clientY,
        born: performance.now(),
        life: 900 + Math.random() * 450,
        size: 5 + Math.random() * 7,
        grow: (power > 1 ? 140 : 86) + Math.random() * 40,
        power
      });
      if (pondRipples.length > 22) pondRipples.shift();
      if (!pondFrame) pondFrame = requestAnimationFrame(drawPond);
    };

    const updatePondLens = (x, y) => {
      const target = document.elementFromPoint(x, y);
      const image = target && target.closest('img');
      if (!image || !image.complete || !image.naturalWidth) {
        pondLens = null;
        return;
      }
      const rect = image.getBoundingClientRect();
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
        pondLens = null;
        return;
      }
      pondLens = { image, rect, x, y, lastMove: performance.now() };
    };

    const syncPondToggle = () => {
      if (!pondToggle) return;
      pondToggle.hidden = !reducePond.matches;
      pondToggle.textContent = pondEnabled ? 'Turn off water ripples' : 'Enable water ripples';
      pondToggle.setAttribute('aria-pressed', String(pondEnabled));
    };

    window.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || !pondEnabled) return;
      const now = performance.now();
      if (now - pondLastRipple < 55) return;
      pondLastRipple = now;
      updatePondLens(event.clientX, event.clientY);
      addPondRipple(event.clientX, event.clientY);
    }, { passive: true });

    window.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      updatePondLens(event.clientX, event.clientY);
      addPondRipple(event.clientX, event.clientY, 2);
    }, { passive: true });

    window.addEventListener('scroll', () => { pondLens = null; }, { passive: true });

    if (pondToggle) {
      pondToggle.addEventListener('click', () => {
        pondEnabled = !pondEnabled;
        if (pondEnabled) resizePond();
        else stopPond();
        syncPondToggle();
      });
    }

    reducePond.addEventListener('change', () => {
      pondPower = reducePond.matches ? 0.65 : 1;
      syncPondToggle();
    });

    window.addEventListener('resize', resizePond);
    resizePond();
    syncPondToggle();
  }
}

const transitionLayer = document.createElement('div');
transitionLayer.className = 'page-transition';
transitionLayer.setAttribute('aria-hidden', 'true');
document.body.appendChild(transitionLayer);
const reducePageMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const portfolioCameraMarkup = `<svg viewBox="0 0 320 200" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="psLens" x1="168" y1="66" x2="168" y2="160" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#4a3b29"/>
      <stop offset=".55" stop-color="#17130f"/>
      <stop offset="1" stop-color="#080706"/>
    </linearGradient>
  </defs>
  <path d="M78 58 94 30h74l16 28" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>
  <rect x="24" y="54" width="272" height="118" rx="24" fill="#0f0d0b" stroke="currentColor" stroke-width="5"/>
  <rect x="38" y="68" width="244" height="90" rx="16" stroke="#b08d57" stroke-width="1.5" opacity=".5"/>
  <circle cx="168" cy="113" r="47" fill="url(#psLens)" stroke="currentColor" stroke-width="5"/>
  <circle cx="168" cy="113" r="35" stroke="#b08d57" stroke-width="3"/>
  <circle class="ps-lens-ring" cx="168" cy="113" r="22" stroke="currentColor" stroke-width="3"/>
  <circle cx="168" cy="113" r="9" fill="#b08d57"/>
  <path d="M131 113h-8M205 113h8M168 76v8M168 142v8" stroke="#b08d57" stroke-width="2" opacity=".8"/>
  <rect x="256" y="72" width="26" height="14" rx="4" stroke="currentColor" stroke-width="3"/>
  <circle cx="62" cy="81" r="10" stroke="currentColor" stroke-width="3"/>
  <circle cx="62" cy="81" r="4" fill="#b08d57"/>
  <path d="M36 108h20M36 118h14" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <text x="62" y="148" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#b08d57">M</text>
  <text x="62" y="158" text-anchor="middle" font-family="Arial, sans-serif" font-size="4.5" letter-spacing="1.2" fill="#f3eee4" opacity=".7">BY YASH</text>
</svg>`;

function playPortfolioShutter() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  let ctx;
  try {
    ctx = new AudioCtx();
  } catch (error) {
    return;
  }
  if (ctx.state === 'suspended' && typeof ctx.resume === 'function') ctx.resume().catch(() => {});
  const now = ctx.currentTime;
  const click = (at, low, high, length, level) => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(high, at);
    filter.frequency.exponentialRampToValueAtTime(low, at + length);
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(at);
    source.stop(at + length);
  };
  click(now, 900, 2600, 0.07, 0.35);
  click(now + 0.085, 600, 1800, 0.14, 0.55);
  window.setTimeout(() => {
    if (ctx.state !== 'closed') ctx.close().catch(() => {});
  }, 900);
}

function runPortfolioTransition(url) {
  if (document.querySelector('.portfolio-shutter')) return;
  document.body.classList.add('is-shooting-portfolio');
  const overlay = document.createElement('div');
  overlay.className = 'portfolio-shutter';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `<div class="ps-camera">${portfolioCameraMarkup}</div><div class="ps-flash"></div><span class="ps-label">Moment Stories by Yash</span>`;
  document.body.appendChild(overlay);
  playPortfolioShutter();
  window.setTimeout(() => overlay.classList.add('is-flashing'), 500);
  window.setTimeout(() => {
    try {
      sessionStorage.setItem('momentPortfolioShutter', '1');
    } catch (error) {}
    window.location.href = url.href;
  }, 760);
}

window.addEventListener('pageshow', (event) => {
  document.body.classList.remove('is-leaving');
  if (!event.persisted) return;
  document.body.classList.remove('is-shooting-portfolio');
  const shutter = document.querySelector('.portfolio-shutter');
  if (shutter) shutter.remove();
});
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href]');
  if (!link || link.target || link.hasAttribute('download')) return;
  const href = link.getAttribute('href') || '';
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
  let url;
  try {
    url = new URL(link.href, window.location.href);
  } catch (error) {
    return;
  }
  if (url.origin !== window.location.origin) return;
  if (url.hash && url.pathname === window.location.pathname) return;
  if (!/\.html?$/.test(url.pathname) && url.pathname !== '/') return;
  const isPortfolio = /\/portfolio(?:\.html)?$/.test(url.pathname);
  if (isPortfolio && !/\/portfolio\.html$/.test(window.location.pathname)) {
    event.preventDefault();
    runPortfolioTransition(url);
    return;
  }
  event.preventDefault();
  document.body.classList.add('is-leaving');
  window.setTimeout(() => {
    window.location.href = url.href;
  }, reducePageMotion.matches ? 0 : 260);
});

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const heroVideo = document.querySelector('.hero-video video');
if (heroVideo) {
  const play = heroVideo.play();
  if (play && typeof play.catch === 'function') play.catch(() => {});
}
