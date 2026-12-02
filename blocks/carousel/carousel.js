const INTERVAL = 6000;

export default function decorate(block) {
  const rows = [...block.children];
  const track = document.createElement('ul');
  track.className = 'carousel-slides';

  rows.forEach((row, i) => {
    const slide = document.createElement('li');
    slide.className = 'carousel-slide';
    slide.setAttribute('aria-roledescription', 'diapositiva');
    slide.setAttribute('aria-label', `${i + 1} de ${rows.length}`);
    const [media, caption] = row.children;
    if (media) {
      media.className = 'carousel-slide-image';
      slide.append(media);
    }
    if (caption?.textContent.trim()) {
      caption.className = 'carousel-slide-caption visually-hidden';
      slide.append(caption);
    }
    slide.querySelectorAll('a[href]').forEach((a) => {
      if (new URL(a.href).origin !== window.location.origin) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    });
    track.append(slide);
  });

  const slides = [...track.children];
  if (!slides.length) return;

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carrusel');
  block.setAttribute('aria-label', 'Destacados');

  const viewport = document.createElement('div');
  viewport.className = 'carousel-viewport';
  viewport.setAttribute('aria-live', 'off');
  viewport.append(track);

  const controls = document.createElement('div');
  controls.className = 'carousel-controls';
  controls.innerHTML = `
    <button type="button" class="carousel-play" aria-pressed="false"><span class="carousel-play-icon" aria-hidden="true"></span><span class="carousel-play-label">Pausa</span></button>
    <button type="button" class="carousel-prev" aria-label="Anterior"></button>
    <div class="carousel-dots"></div>
    <button type="button" class="carousel-next" aria-label="Siguiente"></button>`;
  const dots = controls.querySelector('.carousel-dots');
  slides.forEach((slide, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `Ir a la diapositiva ${i + 1}`);
    dot.dataset.index = i;
    dots.append(dot);
  });

  let current = 0;
  let timer;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = reduceMotion;
  let hovering = false;

  const show = (index) => {
    current = (index + slides.length) % slides.length;
    track.style.transform = `translateX(-${current * 100}%)`;
    slides.forEach((slide, i) => {
      slide.inert = i !== current;
      slide.setAttribute('aria-hidden', i !== current);
    });
    [...dots.children].forEach((dot, i) => dot.setAttribute('aria-current', i === current));
  };

  const stop = () => clearInterval(timer);
  const start = () => {
    stop();
    if (paused || hovering || slides.length < 2) return;
    timer = setInterval(() => show(current + 1), INTERVAL);
  };

  const playButton = controls.querySelector('.carousel-play');
  const syncPlay = () => {
    playButton.querySelector('.carousel-play-label').textContent = paused ? 'Reproducir' : 'Pausa';
    playButton.setAttribute('aria-pressed', paused);
    playButton.classList.toggle('is-paused', paused);
    viewport.setAttribute('aria-live', paused ? 'polite' : 'off');
  };

  playButton.addEventListener('click', () => {
    paused = !paused;
    syncPlay();
    start();
  });
  controls.querySelector('.carousel-prev').addEventListener('click', () => { show(current - 1); start(); });
  controls.querySelector('.carousel-next').addEventListener('click', () => { show(current + 1); start(); });
  dots.addEventListener('click', (e) => {
    const dot = e.target.closest('button');
    if (!dot) return;
    show(Number(dot.dataset.index));
    start();
  });

  viewport.addEventListener('mouseenter', () => { hovering = true; stop(); });
  viewport.addEventListener('mouseleave', () => { hovering = false; start(); });
  block.addEventListener('focusin', () => { hovering = true; stop(); });
  block.addEventListener('focusout', (e) => {
    if (!block.contains(e.relatedTarget)) { hovering = false; start(); }
  });

  if (slides.length < 2) controls.hidden = true;
  block.replaceChildren(viewport, controls);
  show(0);
  syncPlay();
  start();
}
