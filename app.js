(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const video = $('video'), stage = $('stage'), canvas = $('drawing'), ctx = canvas.getContext('2d');
  const activities = SHAPE_ACTIVITIES;
  let activityIndex = 0, nextCheckpointIndex = 0, activity = activities[0];
  let corners = activity.points, frameTransform = FramePerspective.homography(activity.source, activity.target);
  let trace = new PerimeterTrace(corners);
  const visited = activities.map(() => false), finishedActivities = activities.map(() => false);
  const defaultInstruction = 'Bu hangi şekle benziyor? Haydi çizimi tamamla ve şeklimizi bul.';
  let instruction = defaultInstruction;
  const journeyCompletion = 'Tebrikler! Etkinliğimizi tamamladın.';
  let feedback = activity.feedback.map(item => item.text), facts = activity.speech;
  let mode = 'ready', sound = true, activePointer = null, voice = null;
  let scale = 1, dpr = 1, lastHint = 0;
  const narrator = $('narrator');
  narrator.preload = 'auto';
  const effects = new DrawingEffects(() => !narrator.paused && !narrator.ended);
  let narrationQueue = [], narrating = false, narrationVersion = 0, currentNarration = null;
  let completionTimer = null, completionReadyAt = 0;
  let controlsTimer = null, controlsHovered = false;
  const timeline = $('timeline');
  const markerElements = activities.map((item, index) => {
    const marker = index === 0 ? $('activity-marker') : document.createElement('button');
    if (index) {
      marker.id = `activity-marker-${item.id}`; marker.type = 'button'; marker.className = 'activity-marker';
      marker.innerHTML = '<span class="marker-icon" aria-hidden="true">✎</span><span class="marker-label">Çizim</span>';
      document.querySelector('.timeline-path').append(marker);
    }
    marker.dataset.activity = String(index);
    marker.classList.toggle('near-end', index === activities.length - 1);
    marker.addEventListener('click', () => replayActivity(index));
    return marker;
  });
  activities.forEach(item => { const image = new Image(); image.src = item.image; });

  function configureActivity(index) {
    activityIndex = index; activity = activities[index]; corners = activity.points;
    effects.configure(activity.id);
    instruction = activity.instruction || defaultInstruction;
    feedback = activity.feedback.map(item => item.text); facts = activity.speech;
    frameTransform = FramePerspective.homography(activity.source, activity.target);
    trace = activity.type === 'circle' ? new CircleTrace(activity.center, activity.radius) : new PerimeterTrace(corners);
    stage.dataset.shape = activity.id; canvas.dataset.shape = activity.id;
    stage.style.setProperty('--knowledge-clip', activity.clip);
    stage.style.setProperty('--knowledge-scale', activity.knowledgeScale);
    $('freeze').src = activity.image; $('freeze').alt = activity.alt;
    $('drawing').setAttribute('aria-label', activity.type === 'circle' ? 'İstediğin noktadan başlayıp saatin yuvarlak çevresini çiz' : 'İstediğin kenardan başlayıp şeklin çevresini çiz');
    $('discovery-title').textContent = activity.title;
    document.querySelector('.fact-list').innerHTML = activity.facts.map(text => `<li>${text}</li>`).join('');
    $('continue').textContent = index === activities.length - 1 ? 'Hikâyeyi bitir ✓' : 'Devam et →';
  }

  function keepControlsOpen() {
    return controlsHovered || (timeline.contains(document.activeElement) && document.activeElement.matches(':focus-visible'));
  }
  function scheduleControlsHide() {
    clearTimeout(controlsTimer);
    if (keepControlsOpen()) return;
    controlsTimer = setTimeout(() => {
      if (keepControlsOpen()) return;
      stage.classList.remove('controls-visible');
      timeline.inert = true; timeline.setAttribute('aria-hidden', 'true');
    }, 2500);
  }
  function showControls() {
    stage.classList.add('controls-visible');
    timeline.inert = false; timeline.setAttribute('aria-hidden', 'false');
    scheduleControlsHide();
  }
  document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') showControls(); });
  document.addEventListener('pointerdown', () => showControls());
  timeline.addEventListener('pointerenter', () => { controlsHovered = true; showControls(); });
  timeline.addEventListener('pointerleave', () => { controlsHovered = false; scheduleControlsHide(); });
  timeline.addEventListener('focusin', showControls);
  timeline.addEventListener('focusout', scheduleControlsHide);
  document.addEventListener('keydown', e => { if (e.key === 'Tab') showControls(); });

  function updateTransport() {
    const inActivity = ['tracing', 'celebrating', 'complete'].includes(mode);
    $('pause').disabled = inActivity;
    $('pause').textContent = !inActivity && !video.paused ? 'Ⅱ' : '▶';
    $('pause').setAttribute('aria-label', inActivity ? 'Çizim sırasında video duraklatıldı' : video.paused ? 'Videoyu oynat' : 'Videoyu duraklat');
  }

  function maybeRevealDiscovery() {
    clearTimeout(completionTimer);
    if (mode !== 'celebrating' || narrating || narrationQueue.length) return;
    completionTimer = setTimeout(() => {
      if (mode === 'celebrating' && !narrating && !narrationQueue.length) revealDiscovery();
    }, Math.max(0, completionReadyAt - performance.now()));
  }

  function chooseVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = speechSynthesis.getVoices();
    voice = voices.find(v => v.lang.toLowerCase().startsWith('tr')) || null;
  }
  function stopNarration() {
    narrationVersion++; narrationQueue = []; narrating = false; currentNarration = null;
    narrator.pause();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    maybeRevealDiscovery();
  }
  function fallbackSpeech(text, version) {
    if (version !== narrationVersion || !narrating || currentNarration !== text) return;
    narrator.onerror = null;
    if (!('speechSynthesis' in window)) { narrating = false; playNextNarration(); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'tr-TR'; u.rate = .87; u.pitch = 1.05;
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => {
      if (version !== narrationVersion) return;
      narrating = false; currentNarration = null; playNextNarration();
    };
    speechSynthesis.speak(u);
  }
  function playNextNarration() {
    if (narrating || !sound) return;
    if (!narrationQueue.length) { maybeRevealDiscovery(); return; }
    const text = narrationQueue.shift(), version = ++narrationVersion;
    narrating = true; currentNarration = text;
    const recording = text === journeyCompletion ? 'daire-etkinlik-tamamlandi' : text === instruction ? (activity.instructionAudio || 'yonerge') : text === activity.speech ? activity.factsAudio : activity.feedback.find(line => line.text === text)?.audio;
    const audioFile = activityIndex === 0 ? `dikdortgen-${recording}` : recording;
    narrator.src = `assets/audio/${audioFile}.mp3`;
    let fallbackStarted = false;
    const fallback = () => {
      if (fallbackStarted) return;
      fallbackStarted = true; fallbackSpeech(text, version);
    };
    narrator.onended = () => {
      if (version !== narrationVersion || fallbackStarted) return;
      narrating = false; currentNarration = null; playNextNarration();
    };
    narrator.onerror = fallback;
    narrator.play().catch(fallback);
  }
  function speak(text, interrupt = false) {
    if (!sound) return;
    // The opening question must finish, even if a child draws very quickly.
    // Keep only the latest pending encouragement while that question is playing.
    if (interrupt && narrating && currentNarration === instruction && text !== instruction) {
      narrationQueue = [text];
      document.dispatchEvent(new CustomEvent('narration', { detail: text }));
      return;
    }
    if (interrupt) stopNarration();
    document.dispatchEvent(new CustomEvent('narration', { detail: text }));
    narrationQueue.push(text); playNextNarration();
  }
  chooseVoice();
  if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', chooseVoice);

  function setMode(next) { if (next !== 'tracing') effects.stopDrawing(); mode = next; stage.dataset.mode = next; document.body.dataset.mode = next; resize(); updateTimeline(); updateTransport(); }
  function timeText(seconds) {
    const value = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
    return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
  }
  function updateTimeline() {
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 67.066667;
    const inActivity = ['tracing', 'celebrating', 'complete'].includes(mode);
    const current = inActivity ? activity.stop : video.currentTime;
    const percent = Math.max(0, Math.min(100, current / duration * 100));
    $('video-time').textContent = `${timeText(current)} / ${timeText(duration)}`;
    $('timeline-fill').style.width = `${percent}%`;
    $('timeline-progress').setAttribute('aria-valuenow', percent.toFixed(1));
    $('timeline-progress').setAttribute('aria-valuetext', `${timeText(current)} / ${timeText(duration)}${inActivity ? ', çizim etkinliği' : ''}`);
    markerElements.forEach((marker, i) => {
      marker.style.left = `${activities[i].stop / duration * 100}%`;
      marker.classList.toggle('done', finishedActivities[i]);
      marker.disabled = !visited[i]; marker.classList.toggle('unlocked', visited[i]);
      marker.classList.toggle('current', inActivity && i === activityIndex);
      marker.setAttribute('aria-label', visited[i] ? `${activities[i].name} şeklini tekrar çiz` : `${i + 1}. çizim etkinliği henüz izlenmedi`);
      marker.querySelector('.marker-label').textContent = visited[i] ? 'Tekrar çiz' : i === 0 ? 'Çizim' : `Çizim ${i + 1}`;
    });
    const next = activities[nextCheckpointIndex];
    $('timeline-note').textContent = inActivity ? (trace.complete ? `${activity.name} tamamlandı ✓` : 'Çizim zamanı · video durdu') : next ? `Çizim etkinliği · ${timeText(next.stop)}` : 'Dört şekli de keşfettin!';
    document.querySelectorAll('.chapter-tick').forEach(el => { el.style.left = `${Number(el.dataset.time) / duration * 100}%`; });
    const chapter = current >= 55.033333 ? 4 : current >= 40.037 ? 3 : current >= 29.966667 ? 2 : current >= 14.93 ? 1 : 0;
    document.querySelectorAll('.timeline-chapters span').forEach((el, i) => el.classList.toggle('active', i === chapter));
  }
  function setMessage(title, hint) {
    $('message').textContent = title; $('hint').textContent = hint;
    if (mode === 'tracing' || mode === 'celebrating') $('stage-badge').textContent = title;
  }
  function progress() {
    canvas.dataset.completedEdges = String(trace.edge);
    canvas.dataset.partialProgress = String(trace.fraction);
    canvas.dataset.complete = String(trace.complete);
    [...document.querySelectorAll('.edge-progress span')].forEach((el, i) => {
      el.classList.toggle('done', i < trace.edge);
      el.classList.remove('current');
      el.textContent = i < trace.edge ? '✓' : i + 1;
    });
    $('trace-controls').setAttribute('aria-label', activity.type === 'circle' ? `Dairenin yüzde ${Math.round(trace.fraction * 100)} kadarı çizildi` : `${trace.edge} kenar tamamlandı`);
    updateTimeline();
  }
  function fitScene() {
    const width = stage.clientWidth, height = stage.clientHeight;
    const compact = height < 500;
    let availableHeight = height, centerY = height / 2;
    if (mode === 'tracing' || mode === 'celebrating') {
      availableHeight = Math.max(110, height - (compact ? 100 : 130));
      centerY -= compact ? 8 : 0;
    }
    let frameWidth = Math.min(width, availableHeight * 16 / 9), frameHeight = frameWidth * 9 / 16;
    let left = (width - frameWidth) / 2, top = centerY - frameHeight / 2;
    if (mode === 'complete' && width <= 700) {
      frameWidth = width; frameHeight = width * 9 / 16; left = 0;
      const minY = activity.type === 'circle' ? activity.center.y - activity.radius : Math.min(...corners.map(p => p.y));
      const maxY = activity.type === 'circle' ? activity.center.y + activity.radius : Math.max(...corners.map(p => p.y));
      const shapeWidth = activity.type === 'circle' ? activity.radius * 2 : Math.max(...corners.map(p => p.x)) - Math.min(...corners.map(p => p.x));
      const mobileScale = Math.min((height <= 700 ? 95 : 125) / ((maxY - minY) * width / 1920), width * .65 / (shapeWidth * width / 1920));
      stage.style.setProperty('--knowledge-mobile-scale', mobileScale);
      top = (height <= 700 ? 42 : 76) - minY * width / 1920 * mobileScale;
    }
    Object.assign($('scene-layer').style, { width: `${frameWidth}px`, height: `${frameHeight}px`, left: `${left}px`, top: `${top}px` });
  }
  function resize() {
    fitScene();
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scale = width / 1920;
    $('freeze').style.transform = FramePerspective.cssMatrix(frameTransform, scale);
    render();
  }
  function path(points) {
    ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
  }
  function render() {
    if (!['tracing', 'celebrating', 'complete'].includes(mode)) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, 1920, 1080);
    const line = (stage.clientWidth < 600 ? 3.5 : 5) / scale;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Quiet guide line on the object's real outline, not a second drawing area.
    if (activity.type === 'circle') { ctx.beginPath(); ctx.arc(activity.center.x, activity.center.y, activity.radius, 0, Math.PI * 2); }
    else path([...corners, corners[0]]);
    ctx.strokeStyle = 'rgba(255,248,214,.66)'; ctx.lineWidth = line;
    ctx.setLineDash([9 / scale, 9 / scale]);
    ctx.shadowColor = 'rgba(32,53,36,.35)'; ctx.shadowBlur = 3 / scale;
    ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
    // A white halo and dark magenta ink stay distinct on all four real objects.
    const ink = '#a51b70';
    const segments = trace.segments();
    for (const segment of segments) {
      path(segment); ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = line * 1.25 + 3 / scale; ctx.stroke();
    }
    for (const segment of segments) {
      path(segment); ctx.strokeStyle = ink; ctx.lineWidth = line * 1.25; ctx.stroke();
    }
    for (let i = 0; i < corners.length; i++) {
      const p = corners[i], done = trace.completedEdges[i] && trace.completedEdges[(i + corners.length - 1) % corners.length];
      ctx.beginPath(); ctx.arc(p.x, p.y, (done ? 5 : 3) / scale, 0, Math.PI * 2);
      ctx.fillStyle = done ? ink : '#fff6d7bb'; ctx.fill();
      if (done) { ctx.lineWidth = 1.5 / scale; ctx.strokeStyle = '#fffdf7'; ctx.stroke(); }
    }
    if (trace.active && trace.cursor && !trace.complete) {
      const p = trace.cursor;
      ctx.beginPath(); ctx.arc(p.x, p.y, 6 / scale, 0, Math.PI * 2);
      ctx.fillStyle = ink; ctx.fill(); ctx.lineWidth = 2 / scale; ctx.strokeStyle = '#fffdf1'; ctx.stroke();
    }
  }
  function startDrawing(index = nextCheckpointIndex) {
    if (['tracing', 'celebrating', 'complete', 'continuing'].includes(mode)) return;
    if (index >= activities.length) return;
    clearTimeout(completionTimer);
    configureActivity(index); nextCheckpointIndex = index;
    $('journey-complete').hidden = true;
    visited[index] = true; finishedActivities[index] = false;
    video.pause(); setMode('tracing');
    $('start-screen').hidden = true;
    $('freeze').hidden = false; video.style.visibility = 'hidden';
    canvas.hidden = false;
    $('jump').hidden = true; $('error').hidden = true;
    $('stage-badge').textContent = 'Şimdi sıra sende';
    $('step-label').textContent = 'ÇİZGİYİ TAKİP ET, ŞEKLİ BUL'; $('status-icon').textContent = '✎';
    setMessage('Bu hangi şekle benziyor?', activity.type === 'circle' ? 'İstediğin noktadan başla. Yuvarlak çizgiyi iki yönde de takip edebilirsin.' : 'İstediğin kenardan başla. Sağa, sola, yukarı veya aşağı çiz; karar senin!');
    trace.reset(); progress(); resize();
    speak(instruction, true);
  }
  function completed() {
    effects.success();
    finishedActivities[activityIndex] = true;
    setMode('celebrating');
    completionReadyAt = performance.now() + 1800;
    setMessage(feedback[feedback.length - 1], 'Çizdiğin şekle bak! Sesli mesaj bitince onu birlikte tanıyacağız.');
    $('step-label').textContent = 'HARİKA BİR KEŞİF'; $('status-icon').textContent = '✓';
    $('stage-badge').textContent = `${activity.name} tamamlandı!`;
    render(); maybeRevealDiscovery();
  }
  function revealDiscovery() {
    setMode('complete');
    setMessage(activity.title, 'Bilgileri okuyabilir ya da dinleyebilirsin.');
    $('stage-badge').textContent = `Şeklimiz: ${activity.name}`;
    $('discovery').hidden = false;
    render();
    // The traced object moves left and the written facts appear inside the same screen.
  }
  function finishEdge(n) {
    effects.corner(n);
    progress(); if (activity.feedback[n - 1].audio) speak(feedback[n - 1], true);
    if (n === feedback.length) completed();
    else setMessage(feedback[n - 1], 'Çizmeye devam et! İstediğin yönde ilerleyebilirsin.');
  }
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 1920 / rect.width, y: (event.clientY - rect.top) * 1080 / rect.height };
  }
  function tolerance() {
    // 19–24 CSS pixels: finger-friendly, independent of screen resolution.
    const value = (stage.clientWidth < 600 ? 20 : 24) / scale;
    return activity.type === 'circle' ? Math.min(value, activity.radius * .2) : value;
  }
  function release(event) {
    effects.stopDrawing();
    if (activePointer === null || (event && event.pointerId !== activePointer)) return;
    const pointer = activePointer;
    activePointer = null; canvas.dataset.pointerActive = 'false';
    trace.lift(); progress(); render();
    if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    if (mode === 'tracing') $('hint').textContent = 'Çizdiklerin korundu. İstediğin kenardan devam edebilirsin.';
  }
  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'tracing' || activePointer !== null || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const p = point(e);
    if (!trace.begin(p, tolerance() * 1.3)) {
      if (performance.now() - lastHint > 800) { $('hint').textContent = 'Soluk çizginin istediğin yerine dokun ve kenarları takip et.'; lastHint = performance.now(); }
      return;
    }
    activePointer = e.pointerId; canvas.dataset.pointerActive = 'true'; canvas.setPointerCapture(e.pointerId); render();
  });
  canvas.addEventListener('pointermove', e => {
    if (mode !== 'tracing' || e.pointerId !== activePointer) return;
    e.preventDefault();
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const sample of events.length ? events : [e]) {
      const p = point(sample);
      const result = trace.move(p, tolerance());
      if (trace.cursor && !trace.complete) effects.move(trace.cursor.edge || 0);
      else effects.stopDrawing();
      for (const edge of result.finishedEdges) finishEdge(trace.edge - result.finishedEdges.length + result.finishedEdges.indexOf(edge) + 1);
      if (trace.complete) break;
    }
    progress(); render();
  });
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('blur', () => { effects.stopAll(); release(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { effects.stopAll(); release(); if (mode === 'playing' || mode === 'continuing') video.pause(); }
  });
  // Text updates must never cancel the active pointer. Only a real width change does.
  let previousLayout = '';
  new ResizeObserver(() => {
    const layout = `${stage.clientWidth}x${stage.clientHeight}`;
    if (previousLayout && layout !== previousLayout && activePointer !== null) release();
    previousLayout = layout; resize();
  }).observe(stage);

  async function playVideo() {
    $('error').hidden = true;
    try {
      await video.play();
      $('start-screen').hidden = true; updateTransport();
    } catch (err) {
      if (err.name === 'AbortError') return;
      $('error').hidden = false;
    }
  }
  $('start').addEventListener('click', async () => {
    if ('speechSynthesis' in window) { chooseVoice(); speechSynthesis.cancel(); }
    setMode('playing'); $('step-label').textContent = 'HİKÂYEMİZ BAŞLADI';
    setMessage('Kaan ve Zeynep’i izleyelim.', 'Birazdan küçük bir keşif yapacağız.');
    await playVideo();
  });
  function watchTime() {
    updateTimeline();
    const next = activities[nextCheckpointIndex];
    if ((mode === 'playing' || mode === 'continuing') && next && video.currentTime >= next.stop) {
      setMode('playing'); startDrawing(nextCheckpointIndex);
    }
  }
  video.addEventListener('timeupdate', watchTime);
  video.addEventListener('loadedmetadata', updateTimeline);
  if ('requestVideoFrameCallback' in video) {
    const frame = () => { watchTime(); video.requestVideoFrameCallback(frame); };
    video.requestVideoFrameCallback(frame);
  }
  video.addEventListener('error', () => { if (!['tracing', 'celebrating', 'complete'].includes(mode)) $('error').hidden = false; });
  video.addEventListener('play', updateTransport);
  video.addEventListener('pause', updateTransport);
  video.addEventListener('ended', () => {
    if (mode === 'continuing' && nextCheckpointIndex === activities.length && finishedActivities.every(Boolean)) {
      release(); clearTimeout(completionTimer); stopNarration();
      $('freeze').hidden = true; canvas.hidden = true; $('discovery').hidden = true;
      $('start-screen').hidden = true; video.style.visibility = 'hidden';
      setMode('finished'); $('journey-complete').hidden = false;
      setMessage('Tebrikler, etkinliğimizi tamamladın!', 'Yeniden İzle düğmesiyle baştan başlayabilirsin.');
      $('journey-title').focus({ preventScroll: true });
      speak(journeyCompletion, true);
    }
  });
  $('pause').addEventListener('click', () => {
    if (['tracing', 'celebrating', 'complete'].includes(mode)) return;
    if (mode === 'ready') { $('start').click(); return; }
    if (video.ended) { resetPlayback(true); return; }
    video.paused ? playVideo() : video.pause();
  });
  $('jump').addEventListener('click', () => startDrawing());
  $('facts-audio').addEventListener('click', () => speak(facts, true));
  function replayActivity(index) {
    if (!visited[index]) return;
    release(); effects.stopAll(); clearTimeout(completionTimer); stopNarration(); video.pause();
    $('discovery').hidden = true; setMode('ready'); video.currentTime = activities[index].stop;
    startDrawing(index); showControls();
  }
  $('sound').addEventListener('click', () => {
    sound = !sound; video.muted = !sound; effects.setEnabled(sound);
    $('sound').setAttribute('aria-pressed', String(sound));
    $('sound').setAttribute('aria-label', sound ? 'Sesi kapat' : 'Sesi aç');
    $('sound').title = sound ? 'Sesi kapat' : 'Sesi aç';
    $('sound').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9H8L13 5V19L8 15H4Z ${sound ? 'M16 8Q20 12 16 16 M19 5Q25 12 19 19' : 'M17 9L22 15 M22 9L17 15'}"/></svg>`;
    if (!sound) stopNarration();
    if (sound && mode === 'tracing') speak(instruction, true);
    if (sound && mode === 'celebrating') speak(feedback[feedback.length - 1], true);
  });
  async function resetPlayback(autoplay) {
    release(); effects.stopAll(); clearTimeout(completionTimer); stopNarration(); video.pause();
    $('discovery').hidden = true; $('freeze').hidden = true; canvas.hidden = true;
    $('journey-complete').hidden = true;
    $('jump').hidden = true;
    video.style.visibility = ''; $('stage-badge').textContent = 'Birlikte keşfediyoruz';
    nextCheckpointIndex = 0; finishedActivities.fill(false); configureActivity(0);
    trace.reset(); progress(); setMode(autoplay ? 'playing' : 'ready');
    $('step-label').textContent = 'HİKÂYEMİZ BAŞLADI'; $('status-icon').textContent = '▶';
    setMessage('Kaan ve Zeynep’i izleyelim.', 'Birazdan küçük bir keşif yapacağız.');
    video.currentTime = 0; $('start-screen').hidden = autoplay;
    updateTimeline(); updateTransport(); showControls();
    if (autoplay) await playVideo();
  }
  $('replay').addEventListener('click', () => resetPlayback(true));
  $('watch-again').addEventListener('click', () => resetPlayback(true));
  $('continue').addEventListener('click', async () => {
    if (!trace.complete) return;
    release(); effects.stopAll(); stopNarration();
    nextCheckpointIndex = activityIndex + 1;
    setMode('continuing'); canvas.hidden = true; $('freeze').hidden = true;
    $('discovery').hidden = true;
    // Keep the previous video frame hidden until the destination frame is ready.
    video.style.visibility = 'hidden';
    const resumeAt = Math.min(activity.resume, video.duration || activity.resume);
    if (Math.abs(video.currentTime - resumeAt) > .001) {
      await new Promise(resolve => {
        video.addEventListener('seeked', resolve, { once: true });
        video.currentTime = resumeAt;
      });
    }
    if (mode !== 'continuing') return;
    video.style.visibility = '';
    $('stage-badge').textContent = 'Hikâyemiz devam ediyor'; $('status-icon').textContent = '▶';
    $('step-label').textContent = 'KEŞFİNİ TAMAMLADIN';
    setMessage('Haydi, hikâyeye dönelim.', `${activity.name} şeklini artık tanıyorsun!`);
    await playVideo();
    stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('retry').addEventListener('click', () => { video.load(); playVideo(); });
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { $('fullscreen').title = 'Tarayıcı tam ekranı açamadı'; }
  });
  document.addEventListener('fullscreenchange', () => {
    $('fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekranı aç');
    $('fullscreen').setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
    resize();
  });
  configureActivity(0); setMode('ready');
})();
