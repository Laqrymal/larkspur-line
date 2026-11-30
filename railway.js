(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const stateKey = 'larkspur.passenger.v1';
  let state = { booking: null, post: null, finds: {} };
  try {
    const saved = JSON.parse(sessionStorage.getItem(stateKey));
    if (saved && typeof saved.finds === 'object' && saved.finds) state = saved;
  } catch { /* A local-file browser can disallow session storage. The journey still works. */ }
  const save = () => { try { sessionStorage.setItem(stateKey, JSON.stringify(state)); } catch {} };
  const lines = {
    booking: ['Valewick ticket office', 'An overnight ticket to Bellweather, perforation intact.'],
    print: ['The print room', 'Evelyn’s note was tucked behind the Bellweather print.'],
    post: ['Travelling post office', 'The porter stamped your postcard at Alder Fell.'],
    punch: ['Timetable office', 'Both Bellweather arrivals bear the same crescent punch.'],
    reflection: ['Observation car', 'The passenger in the opposite berth stood up.'],
    returned: ['Night sorting office', 'A piece of mail came back before it was due.'],
    radioCode: ['Signal cabin B', 'The guard’s reply. Two little knocks, one long scrape.'],
    carbon: ['Conductor’s office', 'A duplicate ticket from the sleeping-car register.'],
    farWindow: ['Opposite platform', 'Your reflection kept its lantern raised.'],
    ending: ['End of service', 'The inspector recorded your answer.']
  };
  const counter = one('#ll-counter');
  function journal() {
    const entries = Object.entries(lines).filter(([key]) => state.finds[key]);
    one('#ll-journal-lede').textContent = entries.length
      ? 'Saved from this passage. The guard does not collect these pages.'
      : 'Your pages are blank. Tickets, correspondence, and things you notice along the way will appear here.';
    one('#ll-journal-entries').replaceChildren(...entries.map(([, [title, sentence]]) => {
      const row = document.createElement('li');
      const label = document.createElement('small');
      label.textContent = title;
      row.append(label, sentence);
      return row;
    }));
  }
  function lineEvent(key, value = true) {
    if (!Object.hasOwn(lines, key) || state.finds[key] === value) return;
    state.finds[key] = value;
    save();
    journal();
  }
  function reset() {
    try { sessionStorage.removeItem(stateKey); } catch {}
    history.scrollRestoration = 'manual';
    history.replaceState(null, '', location.href.split('#')[0]);
    window.scrollTo(0, 0);
    location.reload();
  }
  window.Lark = { lineEvent, getState: () => state, reset };

  const menu = one('.ll-menu');
  const popnav = one('.ll-popnav');
  function setMenu(open) {
    popnav.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => setMenu(popnav.hidden));
  popnav.addEventListener('click', event => {
    if (event.target.closest('a,button:not(.ll-sound)')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !popnav.hidden) { setMenu(false); menu.focus(); }
  });
  document.addEventListener('pointerdown', event => {
    if (!popnav.hidden && !event.target.closest('.ll-header')) setMenu(false);
  });

  let reverse = false;
  function flipPrint() {
    reverse = !reverse;
    const print = one('.ll-print');
    one('.ll-print-front').hidden = reverse;
    one('.ll-print-back').hidden = !reverse;
    one('.ll-print-back').setAttribute('aria-hidden', String(!reverse));
    print.setAttribute('aria-pressed', String(reverse));
    print.setAttribute('aria-label', reverse ? 'Show the front of the Bellweather travel print' : 'Turn over the Bellweather travel print');
    one('#ll-turn-label').textContent = reverse ? 'View front' : 'View reverse';
    if (reverse) lineEvent('print');
  }
  one('.ll-print').addEventListener('click', flipPrint);
  one('.ll-turn').addEventListener('click', flipPrint);

  const reservation = one('#ll-reservation');
  function renderTicket(edit = false) {
    const ticket = state.booking;
    reservation.hidden = Boolean(ticket) && !edit;
    one('#ll-issued').hidden = !reservation.hidden;
    if (!ticket) return;
    one('#ll-ticket-name').textContent = ticket.name;
    one('#ll-ticket-details').textContent = [ticket.cabin, ticket.guests + (ticket.guests === '1' ? ' passenger' : ' passengers'), ticket.day].join(' · ');
    for (const key of ['name', 'cabin', 'guests', 'day']) reservation.elements.namedItem(key).value = ticket[key];
  }
  function setPane(pane) {
    const isTicket = pane === 'ticket';
    one('#ll-ticket-pane').hidden = !isTicket;
    one('#ll-journal-pane').hidden = isTicket;
    one('#ll-counter-title').textContent = isTicket ? 'Ticket office' : 'Travel journal';
    all('[data-pane]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pane === pane)));
    renderTicket();
    journal();
  }
  all('[data-office]').forEach(button => button.addEventListener('click', () => {
    setPane(button.dataset.office);
    counter.showModal();
  }));
  all('[data-pane]').forEach(button => button.addEventListener('click', () => setPane(button.dataset.pane)));
  one('.ll-close').addEventListener('click', () => counter.close());
  counter.addEventListener('click', event => {
    if (event.target !== counter) return;
    const r = counter.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) counter.close();
  });
  reservation.addEventListener('submit', event => {
    event.preventDefault();
    const ticket = Object.fromEntries(new FormData(reservation));
    ticket.name = ticket.name.trim() || window.LarkLanguage.translate('Traveller');
    state.booking = ticket;
    lineEvent('booking');
    save();
    renderTicket();
    one('#ll-amend').focus({preventScroll: true});
    one('#ll-status').textContent = 'Passage reserved for ' + ticket.name;
    window.dispatchEvent(new Event('lark:booking'));
  });
  one('#ll-amend').addEventListener('click', () => {
    renderTicket(true);
    reservation.elements.namedItem('name').focus();
  });

  const postTo = one('#ll-letter-to'), postText = one('#ll-letter-message');
  const replies = {
    window: 'There were two of you at the glass when I went by. Neither would give up the seat.',
    trees: 'Those are not trees beside the line. Trees do not turn to watch the last carriage.',
    light: 'We put one light on, as you asked. Someone in the empty station across the rails turned on a second.'
  };
  const destinations = {
    self: 'For you, in the morning.', next: 'For the next window passenger.', porter: 'For the porter, Bellweather.'
  };
  function renderPost() {
    const card = state.post;
    one('#ll-post-form').hidden = Boolean(card);
    one('#ll-post-receipt').hidden = !card;
    if (!card) return;
    one('.ll-sent-line').textContent = '“' + card.text + '”';
    one('.ll-sent-dest').textContent = destinations[card.to];
  }
  one('#ll-post-form').addEventListener('submit', event => {
    event.preventDefault();
    state.post = { to: postTo.value, message: postText.value, text: postText.selectedOptions[0].getAttribute('data-original') };
    lineEvent('post');
    save();
    renderPost();
    const receipt = one('#ll-post-receipt');
    receipt.tabIndex = -1;
    receipt.focus({preventScroll: true});
    if (one('#ll-open-mail').getAttribute('aria-expanded') === 'true') renderReturn(true);
  });
  function renderReturn(open) {
    const button = one('#ll-open-mail');
    button.textContent = open ? 'Fold the letter away ↙' : 'Open the envelope ↗';
    button.setAttribute('aria-expanded', String(open));
    one('.ll-envelope-face').hidden = open;
    one('.ll-letter-inside').hidden = !open;
    if (!open) return;
    const card = state.post;
    one('#ll-return-quote').textContent = card ? '“' + card.text + '”' : '“Please keep the other train here until morning.”';
    let reply = card ? replies[card.message] : 'I did. At first light every compartment was empty except yours. Which train are you reading this on?';
    if (card?.to === 'next') reply += ' The next passenger has signed for this already.';
    if (card?.to === 'porter') reply += ' I have been retired for thirty years.';
    one('#ll-return-answer').textContent = reply;
    lineEvent('returned');
  }
  one('#ll-open-mail').addEventListener('click', event => renderReturn(event.currentTarget.getAttribute('aria-expanded') !== 'true'));
  renderPost();

  // A small synthesized soundscape keeps the entire railway playable offline.
  // Nothing is constructed until the passenger explicitly switches the sound on.
  let audio, mix, airFilter, drone, beats, soundOn = false, dark = false, nearInspector = false;
  function tone(freq, time, duration, peak, endFreq = freq) {
    if (!audio || !soundOn || document.hidden) return;
    const source = audio.createOscillator(), gain = audio.createGain();
    source.type = 'sine';
    source.frequency.setValueAtTime(freq, time);
    source.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    source.connect(gain).connect(mix);
    source.start(time); source.stop(time + duration + .02);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
  }
  function makeSoundscape() {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    mix = audio.createGain(); mix.gain.value = .0001; mix.connect(audio.destination);
    const wind = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
    const samples = wind.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < samples.length; i++) {
      brown = (brown + .032 * (Math.random() * 2 - 1)) / 1.023;
      samples[i] = brown * 1.8;
    }
    const loop = audio.createBufferSource(); loop.buffer = wind; loop.loop = true;
    airFilter = audio.createBiquadFilter(); airFilter.type = 'lowpass'; airFilter.frequency.value = 800;
    loop.connect(airFilter).connect(mix); loop.start();
    drone = audio.createOscillator(); drone.frequency.value = 55;
    const under = audio.createGain(); under.gain.value = .046;
    drone.connect(under).connect(mix); drone.start();
  }
  function railBeat() {
    if (!soundOn || document.hidden) return;
    const t = audio.currentTime + .01;
    if (nearInspector) {
      tone(133,t,.21,.10,51); tone(124,t+.32,.18,.074,52);
    } else {
      tone(dark ? 115 : 157,t,.09,.12,55); tone(118,t+(dark ? .31 : .17),.08,.075,45);
    }
    beats = setTimeout(railBeat, nearInspector ? 4700 : dark ? 1590 : 970);
  }
  function roomTone() {
    if (!audio) return;
    airFilter.frequency.setTargetAtTime(dark ? 330 : 800,audio.currentTime,.8);
    drone.frequency.setTargetAtTime(nearInspector ? 37 : dark ? 44 : 55,audio.currentTime,1.2);
  }
  function updateSoundButtons() {
    all('.ll-sound').forEach(button => {
      button.setAttribute('aria-pressed', String(soundOn));
      button.setAttribute('aria-label', soundOn ? 'Turn railway sound off' : 'Turn railway sound on');
      button.querySelector('span').textContent = soundOn ? 'Sound on' : 'Sound off';
    });
  }
  const signalDesk = one('#signals');
  const radioDial = one('#nl-frequency');
  const frequencies = new Set(['810', '930', '1110']);
  let recording;
  function stopRadio() {
    if (recording) { recording.pause(); recording.currentTime = 0; }
  }
  function playRadio() {
    stopRadio();
    if (!soundOn || document.hidden || !frequencies.has(radioDial.value)) return;
    if (!recording) {
      recording = new Audio();
      recording.volume = .64;
    }
    recording.src = 'assets/radio-' + radioDial.value + (window.LarkLanguage.chinese() ? '-zh-cn' : '') + '.mp3';
    recording.play().catch(() => {}); // The entire exchange remains available in print.
  }
  window.addEventListener('lark:language', () => { if (recording && !recording.paused) playRadio(); });
  radioDial.addEventListener('input', playRadio);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) stopRadio();
    }).observe(signalDesk);
  }
  async function toggleSound() {
    if (!audio && !(window.AudioContext || window.webkitAudioContext)) {
      one('#ll-status').textContent = 'Audio is not available in this browser.';
      return;
    }
    try {
      if (!audio) makeSoundscape();
      soundOn = !soundOn;
      clearTimeout(beats);
      updateSoundButtons();
      if (soundOn) {
        await audio.resume();
        if (!soundOn) return;
        const bounds = signalDesk.getBoundingClientRect();
        if (bounds.top < innerHeight && bounds.bottom > 0) playRadio();
        roomTone();
        mix.gain.setTargetAtTime(.4,audio.currentTime,.3);
        railBeat();
      } else {
        stopRadio();
        mix.gain.setTargetAtTime(.0001,audio.currentTime,.06);
        setTimeout(() => { if (!soundOn) audio.suspend().catch(() => {}); }, 400);
      }
    } catch {
      soundOn = false; updateSoundButtons();
      one('#ll-status').textContent = 'This browser could not start the railway audio.';
    }
  }
  all('.ll-sound').forEach(button => button.addEventListener('click', toggleSound));
  document.addEventListener('visibilitychange', () => {
    clearTimeout(beats);
    if (!soundOn || !audio) return;
    if (document.hidden) { stopRadio(); audio.suspend().catch(() => {}); }
    else audio.resume().then(railBeat).catch(() => {});
  });
  document.addEventListener('click', event => {
    if (!soundOn || !audio) return;
    if (event.target.closest('[data-nl-freq]')) {
      playRadio();
    } else if (event.target.closest('[data-nl-ending]')) {
      tone(191,audio.currentTime,.64,.10,45);
    }
  });

  const header = one('.ll-header'), observatory = one('#observatory'), terminus = one('#terminus');
  const reel = one('.nl-film-reel');
  const clamp01 = number => Math.max(0, Math.min(1, number));
  let frame;
  function progress() {
    frame = 0;
    const d = observatory.getBoundingClientRect().top < innerHeight * .52;
    const end = terminus.getBoundingClientRect().top < innerHeight * .68;
    if (d !== dark || end !== nearInspector) { dark = d; nearInspector = end; roomTone(); }
    const r = reel.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) {
      const shot = clamp01(-r.top / Math.max(r.height - innerHeight, 1));
      reel.style.setProperty('--long-shot', clamp01((.48 - shot) / .22));
      reel.style.setProperty('--close-shot', clamp01((shot - .48) / .28));
    }
    header.classList.toggle('ll-afterdark', d);
    header.classList.toggle('ll-in-transit', scrollY > 35);
    header.style.setProperty('--journey-progress', String(Math.min(1,scrollY / Math.max(document.documentElement.scrollHeight - innerHeight, 1))));
  }
  const queueProgress = () => { if (!frame) frame = requestAnimationFrame(progress); };
  window.addEventListener('scroll', queueProgress, {passive:true});
  window.addEventListener('resize', () => { if (innerWidth > 670) setMenu(false); queueProgress(); });
  progress();
})();
