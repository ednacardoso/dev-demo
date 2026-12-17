/* =========================================================
   Interface: menu, animações, tilt 3D, abas, FAQ, formulário,
   banner de cookies e eventos do Google Analytics.
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const track = (name, params = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', name, { page_path: location.pathname, ...params });
  };
  window.siteTrack = track;

  /* Header com fundo ao rolar */
  const header = $('.site-header');
  const onScroll = () => {
    const scrolled = window.scrollY > 40;
    header && header.classList.toggle('is-scrolled', scrolled);
    document.documentElement.classList.toggle('page-scrolled', scrolled);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menu mobile */
  const toggle = $('.nav-toggle');
  const setNav = (open) => {
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('nav-open', open);
  };
  toggle && toggle.addEventListener('click', () => setNav(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('#site-nav a').forEach((a) => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && setNav(false));

  /* Animações de entrada */
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            io.unobserve(en.target);
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  /* Evento: seção visualizada (uma vez por seção) */
  if ('IntersectionObserver' in window) {
    const seen = new Set();
    const so = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          const id = en.target.id;
          if (en.isIntersecting && id && !seen.has(id)) {
            seen.add(id);
            track('section_view', { section_id: id });
            so.unobserve(en.target);
          }
        }),
      { threshold: 0.5 }
    );
    $$('main section[id]').forEach((s) => so.observe(s));
  }

  /* Tilt 3D nos cards */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--rx', ((0.5 - py) * 10).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((px - 0.5) * 12).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* Luz que acompanha o cursor (só desktop) */
  const light = $('.cursor-light');
  if (light && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    let lx = innerWidth / 2, ly = innerHeight / 2, tx = lx, ty = ly, raf = 0;
    const loop = () => {
      lx += (tx - lx) * 0.12;
      ly += (ty - ly) * 0.12;
      light.style.transform = `translate3d(${lx}px, ${ly}px, 0)`;
      raf = Math.abs(tx - lx) + Math.abs(ty - ly) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      document.documentElement.classList.add('has-cursor-light');
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
  }

  /* Abas acessíveis (B2B / B2C) */
  $$('[role="tablist"]').forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      track('select_audience', { audience: tab.dataset.audience });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        let n = null;
        if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* Links que pré-selecionam o perfil no formulário (?perfil=b2b) */
  $$('[data-set-profile]').forEach((a) =>
    a.addEventListener('click', () => {
      const r = $(`input[name="perfil"][value="${a.dataset.setProfile}"]`);
      if (r) r.checked = true;
    })
  );
  $$('[data-set-service]').forEach((a) =>
    a.addEventListener('click', () => {
      const s = $('select[name="servico"]');
      if (s) s.value = a.dataset.setService;
    })
  );

  /* Pré-seleção vinda das páginas de serviço (?servico=powerbi#contato) */
  const qsService = new URLSearchParams(location.search).get('servico');
  const selService = $('select[name="servico"]');
  if (qsService && selService && [...selService.options].some((o) => o.value === qsService)) selService.value = qsService;

  /* Cliques rastreados: data-track="nome_evento" data-track-label="..." */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-track]');
    if (!el) return;
    track(el.dataset.track, { label: el.dataset.trackLabel || el.textContent.trim().slice(0, 80) });
  });

  /* FAQ aberto */
  $$('.faq details').forEach((d) =>
    d.addEventListener('toggle', () => {
      if (d.open) track('faq_open', { question: $('summary', d).textContent.trim().slice(0, 100) });
    })
  );

  /* Formulário de contato */
  const form = $('#contact-form');
  if (form) {
    const status = $('.form-status', form);
    const setStatus = (msg, type) => {
      status.textContent = msg;
      status.className = 'form-status' + (type ? ' is-' + type : '');
    };
    let started = false;
    form.addEventListener('input', () => {
      if (!started) { started = true; track('form_start', { form_id: 'contato' }); }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const data = Object.fromEntries(new FormData(form));
      if (data.website) return; // honeypot anti-spam

      const btn = $('button[type="submit"]', form);
      btn.disabled = true;
      const leadParams = { form_id: 'contato', service: data.servico || 'nao_informado', audience: data.perfil || 'nao_informado' };
      const endpoint = form.dataset.endpoint;

      try {
        if (endpoint) {
          const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
          if (!res.ok) throw new Error('Falha no envio');
          setStatus('Mensagem enviada! Retornaremos em breve.', 'success');
        } else {
          const msg =
            `Olá! Sou ${data.nome}` + (data.empresa ? ` (${data.empresa})` : '') + '.\n' +
            `Perfil: ${data.perfil === 'b2b' ? 'Empresa' : 'Pessoa/pequeno negócio'}\n` +
            `Interesse: ${form.servico.options[form.servico.selectedIndex].text}\n` +
            `E-mail: ${data.email}` + (data.telefone ? ` | Tel: ${data.telefone}` : '') + '\n\n' +
            data.mensagem;
          window.open(`https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
          setStatus('Abrimos o WhatsApp com sua mensagem pronta. É só enviar!', 'success');
        }
        track('generate_lead', leadParams);
        form.reset();
        started = false;
      } catch (err) {
        setStatus('Não foi possível enviar agora. Tente pelo WhatsApp ou e-mail.', 'error');
        track('form_error', { form_id: 'contato' });
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* Banner de cookies */
  const banner = $('#consent');
  if (banner && window.consent) {
    if (!window.consent.get()) banner.hidden = false;
    $$('[data-consent]', banner).forEach((b) =>
      b.addEventListener('click', () => {
        window.consent.set(b.dataset.consent);
        banner.hidden = true;
      })
    );
    $$('[data-open-consent]').forEach((b) => b.addEventListener('click', () => (banner.hidden = false)));
  }

  /* Ano no rodapé */
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();
