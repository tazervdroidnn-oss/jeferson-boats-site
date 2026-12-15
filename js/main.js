(() => {
  const root = document.documentElement;
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('menu');
  const intro = document.querySelector('.intro');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = window.gsap && window.ScrollTrigger;

  // Menu do celular
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.classList.toggle('is-open', open);
    lenis && (open ? lenis.stop() : lenis.start());
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  // Rolagem suave
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  // Âncoras passam pela rolagem suave e fecham o menu
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    lenis ? lenis.scrollTo(target, { offset: -60, duration: 1.4 }) : target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  // Navegação sólida depois do hero
  const wa = document.querySelector('.wa');
  const onScroll = y => {
    nav.classList.toggle('is-solid', y > window.innerHeight * 0.6);
    wa.classList.toggle('is-on', y > window.innerHeight * 0.6); // no topo do celular o hero já tem o botão de WhatsApp
  };
  lenis ? lenis.on('scroll', e => onScroll(e.scroll)) : addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  // Cookies: só o mapa do Google grava cookies, então ele carrega apenas com o aceite
  const cookieBox = document.querySelector('.cookie');
  const map = document.querySelector('.place__map iframe');
  const loadMap = () => { if (!map.src) map.src = map.dataset.src; map.hidden = false; document.querySelector('.place__load')?.remove(); };
  let consent = null;
  try { consent = localStorage.getItem('jb-cookies'); } catch (e) {}
  if (consent === 'yes') loadMap();
  else if (consent === null) cookieBox.hidden = false;
  document.querySelectorAll('[data-cookie]').forEach(b => b.addEventListener('click', () => {
    const yes = b.dataset.cookie === 'yes';
    try { localStorage.setItem('jb-cookies', yes ? 'yes' : 'no'); } catch (e) {}
    if (yes) loadMap();
    cookieBox.hidden = true;
  }));

  const posters = () => document.querySelectorAll('video[data-poster]').forEach(v => { v.poster = v.dataset.poster; });
  document.readyState === 'complete' ? posters() : addEventListener('load', posters, { once: true });

  // Vídeo do hero pausa fora da tela: libera a GPU e a rolagem fica mais leve
  const hv = document.querySelector('.hero__media');
  new IntersectionObserver(([en]) => en.isIntersecting ? hv.play().catch(() => {}) : hv.pause()).observe(hv);

  // Vídeo da pescaria toca só quando visível
  const vid = document.querySelector('.fishing__video video');
  new IntersectionObserver(([en]) => en.isIntersecting ? vid.play().catch(() => {}) : vid.pause(), { threshold: 0.35 }).observe(vid);
  // Drone: só roda quando visível
  const dv = document.querySelector('.aerial__video video');
  new IntersectionObserver(([en]) => en.isIntersecting ? dv.play().catch(() => {}) : dv.pause(), { threshold: 0.35 }).observe(dv);
  // Pousada JM: cada vídeo da faixa só roda quando aparece; setas rolam um cartão
  const jmTrack = document.querySelector('.jm__track');
  const jmIO = new IntersectionObserver(ens => ens.forEach(en => en.isIntersecting ? en.target.play().catch(() => {}) : en.target.pause()), { threshold: 0.5 });
  jmTrack.querySelectorAll('video').forEach(v => jmIO.observe(v));
  const jmArrows = document.querySelectorAll('.jm__arrow');
  const jmEdges = () => {
    jmArrows[0].disabled = jmTrack.scrollLeft < 4;
    jmArrows[1].disabled = jmTrack.scrollLeft > jmTrack.scrollWidth - jmTrack.clientWidth - 4;
  };
  jmArrows.forEach(b => b.addEventListener('click', () => {
    const step = jmTrack.querySelector('.jm__item').offsetWidth + 16;
    jmTrack.scrollBy({ left: b.dataset.dir * step * (innerWidth > 860 ? 2 : 1), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
  jmTrack.addEventListener('scroll', jmEdges, { passive: true });
  jmEdges();
  // Play com som: a prévia roda muda; o botão reinicia o vídeo com áudio
  const fig = vid.closest('.fishing__video');
  const playBtn = fig.querySelector('.play');
  playBtn.addEventListener('click', () => {
    vid.muted = false; vid.currentTime = 0;
    vid.play().catch(() => {});
    fig.classList.add('is-playing');
  });
  vid.addEventListener('click', () => {
    if (!fig.classList.contains('is-playing')) return playBtn.click();
    vid.pause(); vid.muted = true; fig.classList.remove('is-playing');
  });

  // Galeria dos pescadores: arrastar com o mouse e tocar para ampliar
  const track = document.querySelector('.anglers__track');
  // Grupos de fotos que abrem no visualizador: pescadores e hospedagem
  const groups = [[...track.querySelectorAll('.shot__open')], ...Array.from(document.querySelectorAll('.stay__grid, .fleet__gallery, .jm__track'), grid => [...grid.querySelectorAll('.shot__open')])];
  let opens = groups[0];
  let drag = null, moved = false;
  track.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return; // toque já rola nativo
    drag = { x: e.clientX, left: track.scrollLeft, scroll: lenis ? lenis.scroll : scrollY };
    moved = false;
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!moved && Math.abs(dx) < 6) return;
    moved = true;
    track.classList.add('is-dragging');
    if (track.classList.contains('is-pinned')) {
      // fixada: o deslocamento horizontal é a própria rolagem vertical (1:1)
      const y = drag.scroll - dx;
      lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
    } else {
      track.scrollLeft = drag.left - dx;
    }
  });
  addEventListener('pointerup', () => { drag = null; track.classList.remove('is-dragging'); });
  // depois de arrastar, o clique não abre a foto
  track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

  const lb = document.querySelector('.lb');
  const lbImg = lb.querySelector('.lb__img');
  const lbCount = lb.querySelector('.lb__count');
  let cur = 0;
  const show = i => {
    cur = (i + opens.length) % opens.length;
    const btn = opens[cur];
    lbImg.src = btn.dataset.full;
    lbImg.alt = btn.querySelector('img').alt;
    lbCount.textContent = `${cur + 1} / ${opens.length}`;
    new Image().src = opens[(cur + 1) % opens.length].dataset.full; // pré-carrega a próxima
  };
  groups.forEach(g => g.forEach((btn, i) => btn.addEventListener('click', () => {
    opens = g;
    show(i);
    lb.showModal();
    lenis && lenis.stop();
  })));
  lb.addEventListener('close', () => { lenis && lenis.start(); opens[cur].focus({ preventScroll: true }); });
  lb.querySelector('.lb__close').addEventListener('click', () => lb.close());
  lb.querySelector('.lb__prev').addEventListener('click', () => show(cur - 1));
  lb.querySelector('.lb__next').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => e.target === lb && lb.close());
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  let sx = null;
  lbImg.addEventListener('pointerdown', e => (sx = e.clientX));
  lbImg.addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
  });

  // Sem GSAP (CDN fora) ou movimento reduzido: mostra tudo sem animação
  if (!hasGsap || reduce) { intro.remove(); return; }

  // Entrada completa só na primeira visita da sessão
  let seen = false;
  try { seen = sessionStorage.getItem('marion-intro') === '1'; sessionStorage.setItem('marion-intro', '1'); } catch (e) {}

  gsap.registerPlugin(ScrollTrigger);
  window.SplitText && gsap.registerPlugin(SplitText);
  root.classList.add('is-loading');
  lenis && lenis.stop();

  // Entrada 2D: a logo aparece no centro e em 0,5s pousa no lugar dela no menu
  const logo = intro.querySelector('.intro__logo');
  const navLogo = document.querySelector('.nav__brand img');
  const heroLines = gsap.utils.toArray('.hero__title .line > span');
  gsap.set(heroLines, { yPercent: 110 });
  gsap.set(['.hero__tag', '.hero__foot'], { autoAlpha: 0, y: 20 });
  gsap.set('.hero__swoosh', { scaleX: 0, transformOrigin: 'left center' });
  gsap.set('.nav', { autoAlpha: 0 });
  gsap.set(navLogo, { opacity: 0 });

  // A intro espera só o que aparece logo depois dela (a capa do hero), não a página inteira
  const loaded = new Promise(r => {
    const poster = new Image();
    poster.src = document.querySelector('.hero__media').poster;
    poster.decode().then(r, r);
    setTimeout(r, 1500); // shortcut: teto de espera em rede lenta; a página segue mesmo sem a capa
  });

  // A logo já entrou por CSS: o GSAP herda o ponto em que ela está e só completa ~1s de tela
  const op = +getComputedStyle(logo).opacity;
  logo.style.animation = 'none'; intro.style.animation = 'none';
  const tl = gsap.timeline();
  tl.fromTo(logo, { opacity: op, scale: 0.92 + 0.08 * op }, { opacity: 1, scale: 1, duration: 0.3 * (1 - op), ease: 'power2.out' })
    .to({}, { duration: seen ? 0 : Math.max(0, 1 - performance.now() / 1000) });

  Promise.all([seen ? null : loaded, document.fonts.ready, document.fonts.load('900 1em Montserrat').catch(() => {}), new Promise(r => tl.eventCallback('onComplete', r))]).then(() => {
    const from = logo.getBoundingClientRect();
    const to = navLogo.getBoundingClientRect();
    const out = gsap.timeline();
    out.to(logo, {
         x: to.left + to.width / 2 - (from.left + from.width / 2),
         y: to.top + to.height / 2 - (from.top + from.height / 2),
         scale: to.width / from.width,
         duration: 0.5, ease: 'power3.inOut'
       })
       .to(intro, { backgroundColor: 'rgba(11,42,74,0)', duration: 0.5, ease: 'power2.inOut' }, '<')
       .to('.nav', { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, '<0.1')
       .from('.hero__media', { scale: 1.08, duration: 1.4, ease: 'expo.out' }, '<')
       .to(heroLines, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.1 }, '<0.2')
       .to(['.hero__tag', '.hero__foot'], { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, clearProps: 'transform' }, '<0.25')
          .to('.hero__swoosh', { scaleX: 1, duration: 0.9, ease: 'expo.out' }, '<0.1');
    // a logo pousou: troca pela do menu e libera a rolagem já aqui, sem esperar o texto do hero terminar de entrar
    out.call(() => {
      gsap.set(navLogo, { opacity: 1 });
      intro.remove(); root.classList.remove('is-loading'); lenis && lenis.start(); ScrollTrigger.refresh();
    }, null, 0.5);
    initScroll();
  });

  function initScroll() {
    // Títulos sobem linha a linha, depois a descrição conectada aparece
    document.querySelectorAll('[data-split]').forEach(h => {
      const text = h.closest('.head, .anglers__head, .fishing__text, .place__text, .aerial__text, .contact__inner')?.querySelector('.head__text');
      const tl = gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 82%', once: true } });
      if (window.SplitText) {
        const split = SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'tline' });
        tl.from(split.lines, { yPercent: 105, duration: 1, ease: 'expo.out', stagger: 0.1 });
      } else {
        tl.from(h, { y: 30, opacity: 0, duration: 0.8 });
      }
      if (text) tl.from(text, { opacity: 0, x: -16, duration: 0.8, ease: 'power3.out' }, '-=0.6');
    });

    // Pacotes entram em sequência
    gsap.from('.pack', { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '.packs__grid', start: 'top 80%', once: true } });

    // Fotos da hospedagem: revelação em cortina (clip-path)
    gsap.utils.toArray('.ph').forEach((el, i) => {
      gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'expo.inOut', delay: (i % 3) * 0.08, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      gsap.fromTo(el.querySelector('img'), { scale: 1.25 }, { scale: 1, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    // Pescaria: linha do tempo se desenha, diferenciais e vídeo entram
    const fst = { trigger: '.day', start: 'top 80%', once: true };
    gsap.timeline({ scrollTrigger: fst })
      .from('.day li', { opacity: 0, x: -14, duration: 0.7, ease: 'power3.out', stagger: 0.18 })
      .from('.gear li', { opacity: 0, y: 14, duration: 0.6, ease: 'power3.out', stagger: 0.08 }, '-=0.3');
    gsap.from('.fishing__video', { opacity: 0, y: 40, scale: 0.96, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.fishing__video', start: 'top 85%', once: true } });

    // Parallax leve no fundo do contato
    gsap.to('.contact__bg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true } });

    // Pescadores: galeria horizontal fixada no desktop, arrasto nativo no celular
    const mm = gsap.matchMedia();
    mm.add('(min-width: 861px)', () => {
      if (track.scrollWidth <= window.innerWidth) return;
      track.classList.add('is-pinned');
      track.scrollLeft = 0;
      const dist = () => track.scrollWidth - window.innerWidth;
      gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.anglers', start: 'top top', end: () => '+=' + dist(), pin: '.anglers__pin', scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
      });
      return () => track.classList.remove('is-pinned');
    });
  }

  // Pedido de reserva: o navegador valida os campos, aqui só monta o texto e abre o WhatsApp
  const form = document.getElementById('reserva');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const f = form.elements;
    const lines = [
      `Olá, Jeferson! Sou ${f.nome.value.trim()}.`,
      `Pacote: ${f.pacote.value}`,
      `Onde quero pescar: ${f.onde.value}`,
      `Pescadores: ${f.qtd.value}`,
      f.data.value.trim() && `Data desejada: ${f.data.value.trim()}`,
      f.msg.value.trim()
    ].filter(Boolean);
    window.open('https://wa.me/5565993224897?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
  });
})();
