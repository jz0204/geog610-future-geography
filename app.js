(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const progressFill = document.getElementById('progressFill');
  const slideCounter = document.getElementById('slideCounter');
  const chromeSection = document.getElementById('chromeSection');
  const footerTitle = document.getElementById('footerTitle');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const gridBtn = document.getElementById('gridBtn');
  const closeGridBtn = document.getElementById('closeGridBtn');
  const overviewModal = document.getElementById('overviewModal');
  const overviewGrid = document.getElementById('overviewGrid');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const timerBtn = document.getElementById('timerBtn');
  const timerDisplay = document.getElementById('timerDisplay');

  let currentIndex = 0;

  // Initialize slide from URL hash if present
  const hashMatch = window.location.hash.match(/^#slide-(\d+)$/);
  if (hashMatch) {
    const idx = parseInt(hashMatch[1], 10) - 1;
    if (idx >= 0 && idx < slides.length) currentIndex = idx;
  }

  function getFragments(slideEl) {
    return Array.from(slideEl.querySelectorAll('.fragment'));
  }

  function updateChatHint(slideEl) {
    const hint = slideEl.querySelector('#chatStepHint');
    if (!hint) return;
    const frags = getFragments(slideEl);
    const shown = frags.filter((f) => f.classList.contains('is-visible')).length;
    hint.textContent = `Click / Space to reveal (${shown} / ${frags.length})`;
  }

  function renderSlide(index, revealAllFragments = false) {
    currentIndex = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === currentIndex);
    });

    const activeSlide = slides[currentIndex];
    const frags = getFragments(activeSlide);
    if (revealAllFragments) {
      frags.forEach((f) => f.classList.add('is-visible'));
    }
    updateChatHint(activeSlide);

    const pct = ((currentIndex + 1) / slides.length) * 100;
    progressFill.style.width = `${pct}%`;
    slideCounter.textContent = `${currentIndex + 1} / ${slides.length}`;
    chromeSection.textContent = activeSlide.dataset.section || '';
    footerTitle.textContent = activeSlide.dataset.title || '';
    history.replaceState(null, '', `#slide-${currentIndex + 1}`);
  }

  function nextStep() {
    const activeSlide = slides[currentIndex];
    const hiddenFrags = getFragments(activeSlide).filter((f) => !f.classList.contains('is-visible'));
    if (hiddenFrags.length > 0) {
      // Reveal next fragment index group
      const nextOrder = hiddenFrags[0].dataset.frag;
      hiddenFrags
        .filter((f) => f.dataset.frag === nextOrder)
        .forEach((f) => f.classList.add('is-visible'));
      updateChatHint(activeSlide);
      return;
    }
    if (currentIndex < slides.length - 1) {
      renderSlide(currentIndex + 1);
    }
  }

  function prevStep() {
    const activeSlide = slides[currentIndex];
    const visibleFrags = getFragments(activeSlide).filter((f) => f.classList.contains('is-visible'));
    if (visibleFrags.length > 0) {
      const lastOrder = visibleFrags[visibleFrags.length - 1].dataset.frag;
      visibleFrags
        .filter((f) => f.dataset.frag === lastOrder)
        .forEach((f) => f.classList.remove('is-visible'));
      updateChatHint(activeSlide);
      return;
    }
    if (currentIndex > 0) {
      renderSlide(currentIndex - 1);
    }
  }

  prevBtn.addEventListener('click', prevStep);
  nextBtn.addEventListener('click', nextStep);

  // Click anywhere inside chat meme box to advance fragment
  const chatBox = document.getElementById('chatMemeBox');
  if (chatBox) {
    chatBox.addEventListener('click', () => {
      if (slides[currentIndex].contains(chatBox)) {
        nextStep();
      }
    });
  }

  // Overview grid
  function openOverview() {
    overviewGrid.innerHTML = '';
    slides.forEach((s, idx) => {
      const card = document.createElement('button');
      card.className = `overview-card ${idx === currentIndex ? 'is-current' : ''}`;
      card.innerHTML = `
        <span class="overview-num">${String(idx + 1).padStart(2, '0')} · ${s.dataset.section || ''}</span>
        <span class="overview-title">${s.dataset.title || `Slide ${idx + 1}`}</span>
      `;
      card.addEventListener('click', () => {
        overviewModal.hidden = true;
        renderSlide(idx);
      });
      overviewGrid.appendChild(card);
    });
    overviewModal.hidden = false;
  }

  gridBtn.addEventListener('click', openOverview);
  closeGridBtn.addEventListener('click', () => {
    overviewModal.hidden = true;
  });

  // Fullscreen
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }
  fullscreenBtn.addEventListener('click', toggleFullscreen);

  // Subtle presenter timer
  let timerRunning = false;
  let secondsElapsed = 0;
  let timerHandle = null;

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function toggleTimer() {
    if (timerRunning) {
      clearInterval(timerHandle);
      timerRunning = false;
    } else {
      timerRunning = true;
      timerHandle = setInterval(() => {
        secondsElapsed += 1;
        timerDisplay.textContent = formatTime(secondsElapsed);
      }, 1000);
    }
  }
  timerBtn.addEventListener('click', toggleTimer);

  // Keyboard shortcuts (disabled while editing editable JEV box)
  document.addEventListener('keydown', (e) => {
    if (document.activeElement?.isContentEditable) return;

    if (!overviewModal.hidden) {
      if (e.key === 'Escape') overviewModal.hidden = true;
      return;
    }

    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
      e.preventDefault();
      nextStep();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      prevStep();
    } else if (e.key === 'g' || e.key === 'G') {
      openOverview();
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    } else if (e.key === 't' || e.key === 'T') {
      toggleTimer();
    }
  });

  // ==========================================================
  // Slide 4: Interactive Kwan (2016) Figures 1–2 Cell-Tower SVG
  // ==========================================================
  const kwanLayer = document.getElementById('kwanDynamicLayer');
  const kwanReadout = document.getElementById('kwanReadout');
  const kwanState = { tower: 'set1', mode: 'direct' };

  const towerConfigs = {
    set1: {
      color: '#B83A2D',
      label: 'Tower Set 1 (Red)',
      towers: [
        { x: 92, y: 58, name: 'Tower 1A' },
        { x: 230, y: 222, name: 'Tower 1B' },
        { x: 372, y: 58, name: 'Tower 1C' },
      ],
      snapPoints: '92,58 92,140 116,140 116,195 230,195 230,222 268,222 268,85 372,85 372,58',
    },
    set2: {
      color: '#1F6B52',
      label: 'Tower Set 2 (Green)',
      towers: [
        { x: 76, y: 188, name: 'Tower 2A' },
        { x: 205, y: 88, name: 'Tower 2B' },
        { x: 382, y: 188, name: 'Tower 2C' },
      ],
      snapPoints: '76,188 76,140 192,140 192,88 268,88 268,195 382,195 382,188',
    },
  };

  function renderKwanDiagram() {
    if (!kwanLayer) return;
    const cfg = towerConfigs[kwanState.tower];
    const markerId = kwanState.tower === 'set1' ? 'arrowSet1' : 'arrowSet2';
    const [t1, t2, t3] = cfg.towers;
    let svgHtml = '';

    // Draw towers
    cfg.towers.forEach((t) => {
      svgHtml += `
        <circle cx="${t.x}" cy="${t.y}" r="6" fill="${cfg.color}" />
        <circle cx="${t.x}" cy="${t.y}" r="12" fill="none" stroke="${cfg.color}" stroke-opacity="0.28" />
        <text x="${t.x}" y="${t.y - 12}" text-anchor="middle" font-size="9.5" fill="${cfg.color}" font-family="JetBrains Mono, monospace">${t.name}</text>
      `;
    });

    if (kwanState.mode === 'direct') {
      svgHtml += `
        <polyline points="${t1.x},${t1.y} ${t2.x},${t2.y} ${t3.x},${t3.y}"
          fill="none" stroke="${cfg.color}" stroke-width="2.5" marker-end="url(#${markerId})" />
      `;
      kwanReadout.innerHTML = `
        <span><strong>Config:</strong> ${cfg.label} · Direct Tower-to-Tower</span>
        <span><strong>Effect:</strong> Arbitrary diagonals overestimate actual trip length</span>
      `;
    } else if (kwanState.mode === 'snap') {
      svgHtml += `
        <polyline points="${cfg.snapPoints}"
          fill="none" stroke="${cfg.color}" stroke-width="2.5" stroke-dasharray="6 4" marker-end="url(#${markerId})" />
      `;
      kwanReadout.innerHTML = `
        <span><strong>Config:</strong> ${cfg.label} · Snapped to Street Grid</span>
        <span><strong>Effect:</strong> Still wrong path &amp; longer than true path (cf. ~20% error, Gong et al.)</span>
      `;
    } else {
      // Ping-pong oscillation between t1 and t2 while user is stationary
      svgHtml += `
        <circle cx="160" cy="140" r="5" fill="#1E4D7B" />
        <text x="160" y="160" text-anchor="middle" font-size="9.5" fill="#1E4D7B" font-family="Inter, sans-serif">Stationary user</text>
        <polyline points="${t1.x},${t1.y} ${t2.x},${t2.y} ${t1.x},${t1.y} ${t2.x},${t2.y}"
          fill="none" stroke="${cfg.color}" stroke-width="2.2" stroke-dasharray="4 3" />
      `;
      kwanReadout.innerHTML = `
        <span><strong>Config:</strong> ${cfg.label} · Overlapping Signal Ping-Pong</span>
        <span><strong>Effect:</strong> Stationary phone appears to travel km in seconds</span>
      `;
    }

    kwanLayer.innerHTML = svgHtml;
  }

  document.querySelectorAll('.svg-controls .ctrl-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.tower) {
        kwanState.tower = btn.dataset.tower;
        document.querySelectorAll('[data-tower]').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
      }
      if (btn.dataset.mode) {
        kwanState.mode = btn.dataset.mode;
        document.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
      }
      renderKwanDiagram();
    });
  });

  // ==========================================================
  // Slide 11: Demo Grid View Switcher
  // ==========================================================
  const demoGrid = document.getElementById('demoGrid');
  document.querySelectorAll('.demo-tabs .ctrl-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.demo-tabs .ctrl-btn').forEach((b) => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      if (demoGrid && btn.dataset.demo) {
        demoGrid.dataset.view = btn.dataset.demo;
      }
    });
  });

  renderKwanDiagram();
  renderSlide(currentIndex);
})();
