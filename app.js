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

  let streamRafId = null;

  function stopStreaming() {
    if (streamRafId) {
      cancelAnimationFrame(streamRafId);
      streamRafId = null;
    }
    document.querySelectorAll('.stream-cursor').forEach((c) => c.remove());
  }

  function finishAllStreaming(slideEl) {
    stopStreaming();
    slideEl.querySelectorAll('.stream-line').forEach((el) => {
      if (el.dataset.fullText && el.classList.contains('is-visible')) {
        el.textContent = el.dataset.fullText;
      }
    });
  }

  function startStreamLine(el) {
    const fullText = el.dataset.fullText;
    if (!fullText) return;
    stopStreaming();
    el.textContent = '';
    const textNode = document.createTextNode('');
    const cursor = document.createElement('span');
    cursor.className = 'stream-cursor';
    el.appendChild(textNode);
    el.appendChild(cursor);

    let idx = 0;
    const stepSize = fullText.length > 100 ? 2 : 1;
    let lastTime = performance.now();
    const intervalMs = 18;

    function tick(now) {
      if (!el.classList.contains('is-visible')) {
        stopStreaming();
        return;
      }
      if (now - lastTime >= intervalMs) {
        idx = Math.min(fullText.length, idx + stepSize);
        textNode.nodeValue = fullText.slice(0, idx);
        lastTime = now;
      }
      if (idx < fullText.length) {
        streamRafId = requestAnimationFrame(tick);
      } else {
        cursor.remove();
        streamRafId = null;
      }
    }

    streamRafId = requestAnimationFrame(tick);
  }

  function updateChatHint(slideEl) {
    const hint = slideEl.querySelector('#chatStepHint');
    if (!hint) return;
    const frags = getFragments(slideEl);
    const shown = frags.filter((f) => f.classList.contains('is-visible')).length;
    hint.textContent = `Click / Space to stream (${shown} / ${frags.length})`;
  }

  function renderSlide(index, revealAllFragments = false) {
    stopStreaming();
    // Pause any playing promo video when navigating away
    document.querySelectorAll('video').forEach((v) => {
      if (!slides[index]?.contains(v)) v.pause();
    });

    currentIndex = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === currentIndex);
    });

    const activeSlide = slides[currentIndex];
    const frags = getFragments(activeSlide);
    if (revealAllFragments) {
      frags.forEach((f) => {
        f.classList.add('is-visible');
        if (f.classList.contains('stream-line') && f.dataset.fullText) {
          f.textContent = f.dataset.fullText;
        }
      });
    }
    updateChatHint(activeSlide);

    const pct = ((currentIndex + 1) / slides.length) * 100;
    progressFill.style.width = `${pct}%`;
    slideCounter.textContent = `${currentIndex + 1} / ${slides.length}`;
    chromeSection.textContent = activeSlide.dataset.section || '';
    footerTitle.textContent = activeSlide.dataset.title || '';
    history.replaceState(null, '', `#slide-${currentIndex + 1}`);

    // Start or pause Slide 4 automatic animation loop based on visibility
    if (typeof syncKwanAutoLoop === 'function') {
      syncKwanAutoLoop(activeSlide.querySelector('#kwanSvg') !== null);
    }
  }

  function nextStep() {
    const activeSlide = slides[currentIndex];
    // If currently streaming, complete current line instantaneously on next click/Space
    if (streamRafId) {
      finishAllStreaming(activeSlide);
      return;
    }
    const hiddenFrags = getFragments(activeSlide).filter((f) => !f.classList.contains('is-visible'));
    if (hiddenFrags.length > 0) {
      const nextOrder = hiddenFrags[0].dataset.frag;
      const group = hiddenFrags.filter((f) => f.dataset.frag === nextOrder);
      group.forEach((f) => {
        f.classList.add('is-visible');
        if (f.classList.contains('stream-line')) {
          startStreamLine(f);
        }
      });
      updateChatHint(activeSlide);
      return;
    }
    if (currentIndex < slides.length - 1) {
      renderSlide(currentIndex + 1);
    }
  }

  function prevStep() {
    const activeSlide = slides[currentIndex];
    stopStreaming();
    const visibleFrags = getFragments(activeSlide).filter((f) => f.classList.contains('is-visible'));
    if (visibleFrags.length > 0) {
      const lastOrder = visibleFrags[visibleFrags.length - 1].dataset.frag;
      visibleFrags
        .filter((f) => f.dataset.frag === lastOrder)
        .forEach((f) => {
          f.classList.remove('is-visible');
          if (f.classList.contains('stream-line')) {
            f.textContent = '';
          }
        });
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
  // Slide 4: Interactive & Auto-Playing Kwan (2016) Figs 1–2 SVG
  // ==========================================================
  const kwanLayer = document.getElementById('kwanDynamicLayer');
  const kwanReadout = document.getElementById('kwanReadout');
  const kwanAutoBtn = document.getElementById('kwanAutoBtn');
  const kwanState = { tower: 'set1', mode: 'direct' };

  const kwanSequence = [
    { tower: 'set1', mode: 'direct' },
    { tower: 'set1', mode: 'snap' },
    { tower: 'set2', mode: 'direct' },
    { tower: 'set2', mode: 'snap' },
    { tower: 'set1', mode: 'pingpong' },
  ];
  let kwanSeqIdx = 0;
  let kwanAutoEnabled = true;
  let kwanAutoTimer = null;
  let kwanRafId = null;
  let kwanAnimStart = 0;

  const towerConfigs = {
    set1: {
      color: '#B83A2D',
      label: 'Tower Set 1 (Red)',
      towers: [
        { x: 92, y: 58, name: 'Tower 1A' },
        { x: 230, y: 222, name: 'Tower 1B' },
        { x: 372, y: 58, name: 'Tower 1C' },
      ],
      snapPathD: 'M 92 58 L 92 140 L 116 140 L 116 195 L 230 195 L 230 222 L 268 222 L 268 85 L 372 85 L 372 58',
    },
    set2: {
      color: '#1F6B52',
      label: 'Tower Set 2 (Green)',
      towers: [
        { x: 76, y: 188, name: 'Tower 2A' },
        { x: 205, y: 88, name: 'Tower 2B' },
        { x: 382, y: 188, name: 'Tower 2C' },
      ],
      snapPathD: 'M 76 188 L 76 140 L 192 140 L 192 88 L 268 88 L 268 195 L 382 195 L 382 188',
    },
  };

  function syncKwanButtons() {
    document.querySelectorAll('[data-tower]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.tower === kwanState.tower);
    });
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.mode === kwanState.mode);
    });
    if (kwanAutoBtn) {
      kwanAutoBtn.classList.toggle('is-selected', kwanAutoEnabled);
      kwanAutoBtn.textContent = kwanAutoEnabled ? 'Auto: On' : 'Auto: Off';
    }
  }

  function stopKwanRaf() {
    if (kwanRafId) {
      cancelAnimationFrame(kwanRafId);
      kwanRafId = null;
    }
  }

  function startKwanRaf(mode) {
    stopKwanRaf();
    const inferredPath = document.getElementById('kwanInferredPath');
    const inferredDot = document.getElementById('kwanInferredDot');
    const actualDot = document.getElementById('kwanActualDot');
    if (!inferredPath || !inferredDot) return;

    const totalLen = inferredPath.getTotalLength();
    const duration = mode === 'pingpong' ? 1100 : 2100;
    kwanAnimStart = performance.now();

    function tick(now) {
      const elapsed = now - kwanAnimStart;
      const t = (elapsed % duration) / duration;

      const pt = inferredPath.getPointAtLength(t * totalLen);
      inferredDot.setAttribute('cx', pt.x.toFixed(1));
      inferredDot.setAttribute('cy', pt.y.toFixed(1));

      if (actualDot) {
        const ax = 58 + t * (396 - 58);
        actualDot.setAttribute('cx', ax.toFixed(1));
        actualDot.setAttribute('cy', '140');
      }

      kwanRafId = requestAnimationFrame(tick);
    }

    kwanRafId = requestAnimationFrame(tick);
  }

  function renderKwanDiagram() {
    if (!kwanLayer) return;
    syncKwanButtons();
    const cfg = towerConfigs[kwanState.tower];
    const markerId = kwanState.tower === 'set1' ? 'arrowSet1' : 'arrowSet2';
    const [t1, t2, t3] = cfg.towers;
    let svgHtml = '';

    // Draw towers with pulsing radar ring
    cfg.towers.forEach((t, idx) => {
      svgHtml += `
        <circle cx="${t.x}" cy="${t.y}" r="8" fill="none" stroke="${cfg.color}" stroke-width="1.6"
          class="kwan-tower-pulse" style="animation-delay: ${idx * 0.35}s" />
        <circle cx="${t.x}" cy="${t.y}" r="6" fill="${cfg.color}" />
        <text x="${t.x}" y="${t.y - 12}" text-anchor="middle" font-size="9.5" fill="${cfg.color}" font-family="JetBrains Mono, monospace">${t.name}</text>
      `;
    });

    if (kwanState.mode === 'direct') {
      const d = `M ${t1.x} ${t1.y} L ${t2.x} ${t2.y} L ${t3.x} ${t3.y}`;
      svgHtml += `
        <path id="kwanInferredPath" d="${d}" fill="none" stroke="${cfg.color}" stroke-width="2.6"
          class="kwan-path-draw" marker-end="url(#${markerId})" />
        <circle id="kwanInferredDot" cx="${t1.x}" cy="${t1.y}" r="5.5" fill="${cfg.color}" stroke="#FAF9F6" stroke-width="1.5" />
        <circle id="kwanActualDot" cx="58" cy="140" r="5" fill="#121821" stroke="#FAF9F6" stroke-width="1.5" />
      `;
      kwanReadout.innerHTML = `
        <span><strong>Config:</strong> ${cfg.label} · Direct Tower-to-Tower</span>
        <span><strong>Effect:</strong> Arbitrary diagonals overestimate actual trip length</span>
      `;
    } else if (kwanState.mode === 'snap') {
      svgHtml += `
        <path id="kwanInferredPath" d="${cfg.snapPathD}" fill="none" stroke="${cfg.color}" stroke-width="2.6"
          stroke-dasharray="7 5" class="kwan-path-flow" marker-end="url(#${markerId})" />
        <circle id="kwanInferredDot" cx="${t1.x}" cy="${t1.y}" r="5.5" fill="${cfg.color}" stroke="#FAF9F6" stroke-width="1.5" />
        <circle id="kwanActualDot" cx="58" cy="140" r="5" fill="#121821" stroke="#FAF9F6" stroke-width="1.5" />
      `;
      kwanReadout.innerHTML = `
        <span><strong>Config:</strong> ${cfg.label} · Snapped to Street Grid</span>
        <span><strong>Effect:</strong> Still wrong path &amp; longer than true path (cf. ~20% error, Gong et al.)</span>
      `;
    } else {
      const bouncePath = `M ${t1.x} ${t1.y} L ${t2.x} ${t2.y} L ${t1.x} ${t1.y}`;
      svgHtml += `
        <circle cx="160" cy="140" r="5.5" fill="#1E4D7B" />
        <text x="160" y="160" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1E4D7B" font-family="Inter, sans-serif">Stationary user</text>
        <path id="kwanInferredPath" d="${bouncePath}" fill="none" stroke="${cfg.color}" stroke-width="2.2"
          stroke-dasharray="5 4" class="kwan-path-flow" />
        <circle id="kwanInferredDot" cx="${t1.x}" cy="${t1.y}" r="5.5" fill="${cfg.color}" stroke="#FAF9F6" stroke-width="1.5" />
      `;
      kwanReadout.innerHTML = `
        <span><strong>Config:</strong> ${cfg.label} · Overlapping Signal Ping-Pong</span>
        <span><strong>Effect:</strong> Stationary phone appears to travel km in seconds</span>
      `;
    }

    kwanLayer.innerHTML = svgHtml;
    startKwanRaf(kwanState.mode);
  }

  function syncKwanAutoLoop(isSlide4Active) {
    if (kwanAutoTimer) {
      clearInterval(kwanAutoTimer);
      kwanAutoTimer = null;
    }
    if (!isSlide4Active) {
      stopKwanRaf();
      return;
    }
    renderKwanDiagram();
    if (kwanAutoEnabled) {
      kwanAutoTimer = setInterval(() => {
        kwanSeqIdx = (kwanSeqIdx + 1) % kwanSequence.length;
        kwanState.tower = kwanSequence[kwanSeqIdx].tower;
        kwanState.mode = kwanSequence[kwanSeqIdx].mode;
        renderKwanDiagram();
      }, 2800);
    }
  }

  document.querySelectorAll('.svg-controls .ctrl-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.id === 'kwanAutoBtn') {
        kwanAutoEnabled = !kwanAutoEnabled;
        syncKwanButtons();
        syncKwanAutoLoop(slides[currentIndex]?.querySelector('#kwanSvg') !== null);
        return;
      }
      // Manual selection pauses auto-cycle so speaker can point to a specific case
      kwanAutoEnabled = false;
      syncKwanAutoLoop(false);
      if (btn.dataset.tower) kwanState.tower = btn.dataset.tower;
      if (btn.dataset.mode) kwanState.mode = btn.dataset.mode;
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

  // ==========================================================
  // Slide 14: Closing Interactive Yes/No Branch
  // ==========================================================
  const closingPromptStage = document.getElementById('closingPromptStage');
  const closingBackupStage = document.getElementById('closingBackupStage');
  const closingFinalStage = document.getElementById('closingFinalStage');
  const choiceYesBtn = document.getElementById('choiceYesBtn');
  const choiceNoBtn = document.getElementById('choiceNoBtn');
  const finishAfterBackupBtn = document.getElementById('finishAfterBackupBtn');

  function setClosingStage(stageName) {
    if (!closingPromptStage || !closingBackupStage || !closingFinalStage) return;
    closingPromptStage.hidden = stageName !== 'prompt';
    closingBackupStage.hidden = stageName !== 'backup';
    closingFinalStage.hidden = stageName !== 'final';
  }

  choiceYesBtn?.addEventListener('click', () => setClosingStage('backup'));
  choiceNoBtn?.addEventListener('click', () => setClosingStage('final'));
  finishAfterBackupBtn?.addEventListener('click', () => setClosingStage('final'));
  document.querySelectorAll('[data-reset-closing]').forEach((btn) => {
    btn.addEventListener('click', () => setClosingStage('prompt'));
  });

  const projectReel = document.getElementById('projectReel');
  const projectPlaybackBtn = document.getElementById('projectPlaybackBtn');
  const projectGroup = projectReel.querySelector('.project-reel-group');
  const repeatedGroup = projectGroup.cloneNode(true);
  repeatedGroup.setAttribute('aria-hidden', 'true');
  projectGroup.after(repeatedGroup);

  projectPlaybackBtn.addEventListener('click', () => {
    const paused = projectReel.classList.toggle('is-paused');
    projectPlaybackBtn.textContent = paused ? 'Play' : 'Pause';
  });
  projectPlaybackBtn.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
  projectReel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.stopPropagation();
  });

  renderSlide(currentIndex);
})();
