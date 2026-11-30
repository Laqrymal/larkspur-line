(() => {
  function initNight() {
    if (!document.getElementById('nl-frequency')) return;

    const byId = id => document.getElementById(id);
    const all = selector => Array.from(document.querySelectorAll(selector));
    const routeState = () => window.Lark?.getState?.() || {};
    const notebook = {};
    const found = key => Boolean(notebook[key] || routeState().finds?.[key]);
    const mark = (key, value = true) => {
      if (notebook[key] === value) return;
      notebook[key] = value;
      window.Lark?.lineEvent?.(key, value);
    };
    const nameOnTicket = () => {
      const name = routeState().booking?.name;
      return typeof name === 'string' && name.trim() ? name.trim() : '';
    };

    // The audio is optional. Radio testimony always has a complete written equivalent.
    const channels = new Map([
      [810, ['Bellweather cabin', '“Coach Two has passed my post.” A pause. “Coach Two has passed my post.” The second voice has the same cough in it.']],
      [930, ['Guard’s reply', 'Two little knocks. One long scrape. “Use the back of a duplicate ticket. He hears the reply and has to leave you with the relief crew.”']],
      [1110, ['Dining-car service', 'Porcelain rattles. A woman quietly counts four place settings. A fifth voice, very near the microphone, asks for a spoon.']]
    ]);
    const dial = byId('nl-frequency');
    const radio = document.querySelector('.nl-radio');
    const presetButtons = all('[data-nl-freq]');
    let heardChannel;

    function tune() {
      const value = Number(dial.value);
      const position = (value - Number(dial.min)) / (Number(dial.max) - Number(dial.min));
      // Position is relative to the printed scale, not the outside of the brass bezel.
      radio.style.setProperty('--nl-needle-pos', (8 + 84 * position) + '%');
      radio.style.setProperty('--nl-angle', (-125 + position * 250) + 'deg');
      byId('nl-frequency-out').textContent = value + ' kHz';
      dial.setAttribute('aria-valuetext', value + ' kilohertz' + (channels.has(value) ? ', ' + channels.get(value)[0] : ''));
      presetButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.nlFreq) === value)));

      const nearest = [...channels.keys()].reduce((a, b) => Math.abs(a - value) <= Math.abs(b - value) ? a : b);
      const nearby = Math.abs(nearest - value) <= 20;
      const station = channels.get(value);
      const channelKey = station ? value : nearby ? 'bleed' : 'hiss';
      if (heardChannel === channelKey) return;
      heardChannel = channelKey;
      const message = station || (nearby
        ? ['Carrier bleed', 'A voice catches on the edge of the dial. A small turn should bring it in.']
        : ['Open channel', 'A low hiss. Somewhere beneath it, a spoon goes round and round a cup.']);
      byId('nl-channel').textContent = message[0];
      byId('nl-transmission').textContent = message[1];
      if (value === 930) {
        mark('radioCode');
        updateChoices();
      }
    }
    presetButtons.forEach(button => button.addEventListener('click', () => {
      dial.value = button.dataset.nlFreq;
      tune();
    }));
    dial.addEventListener('input', tune);

    const berthButtons = all('[data-nl-berth]');
    const carbonToggle = byId('nl-carbon-toggle');
    const slip = byId('nl-keep-slip');
    let carbonShown = false;
    let currentBerth = 0;
    const topSheetNotes = [
      'C / 1. One clean punch. A little alpine soil on the blanket.',
      'C / 2. The sleeper asked for a wake-up call at Alder Fell. His shoes are still warm.',
      'C / 3. A blue ribbon marks the page of a book. The same page has been read soft on both sides.',
      'C / 4. A crescent is missing from the ticket, but the attendant has not punched this carriage yet.'
    ];
    const carbonNotes = [
      'C / 1. The pencil bears down twice on a single name. The lower signature leans the other way.',
      'C / 2. The wake-up call is pencilled in as yesterday. The reply box reads “still knocking.”',
      'C / 3. In the margin someone has written, “She reads from the back of the book on the other train.”',
      'C / 4. Two tickets fit this crescent. Only one was sold. The loose copy is folded behind the sheet.'
    ];
    function inspect() {
      const name = nameOnTicket();
      byId('nl-copy-number').textContent = carbonShown ? 'FORM 14 / CARBON' : 'FORM 14 / ORIGINAL';
      byId('nl-ledger').classList.toggle('nl-carbon', carbonShown);
      carbonToggle.textContent = carbonShown ? 'Lower the top sheet' : 'Lift the top sheet';
      carbonToggle.setAttribute('aria-pressed', String(carbonShown));
      document.querySelector('[data-nl-name]').toggleAttribute('data-verbatim', Boolean(name));
      document.querySelector('[data-nl-name]').textContent = carbonShown ? (name || 'Issued twice') : (name || 'Unreserved');
      const note = carbonShown && currentBerth === 3 && found('carbon')
        ? 'C / 4. There is a clean outline in the carbon dust where you took the duplicate ticket.'
        : (carbonShown ? carbonNotes : topSheetNotes)[currentBerth];
      byId('nl-berth-note').textContent = note;
      slip.hidden = !(carbonShown && currentBerth === 3 && !found('carbon'));
      berthButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === currentBerth)));
    }
    berthButtons.forEach((button, index) => button.addEventListener('click', () => {
      currentBerth = index;
      inspect();
    }));
    carbonToggle.addEventListener('click', () => {
      carbonShown = !carbonShown;
      inspect();
    });
    slip.addEventListener('click', () => {
      mark('carbon');
      // Focus returns to the berth before its temporary action disappears.
      berthButtons[3].focus({ preventScroll: true });
      inspect();
      updateChoices();
    });

    const sightings = {
      near: ['Near compartment', 'A silk lampshade tips as though someone just stood up. Under it are the four cups from your carriage. The fifth is overturned.', 9, 50],
      signal: ['Distant signal', 'A single red signal burns between the trains. Its reflection in the rainwater is green. The drops around it are rising off the stones.', 62, 47],
      window: ['Far window', 'The other lantern swings up to meet yours. Its holder has the same sleeve caught at the cuff. You lower your hand. They don’t.', 77, 48]
    };
    const platform = byId('nl-platform');
    const targets = all('[data-nl-target]');
    let focusedSight;
    function pointLamp(x, y) {
      platform.style.setProperty('--nl-lamp-x', x + '%');
      platform.style.setProperty('--nl-lamp-y', y + '%');
    }
    function examine(key) {
      const [label, description, x, y] = sightings[key];
      focusedSight = key;
      pointLamp(x, y);
      byId('nl-object-label').textContent = label;
      byId('nl-object-detail').textContent = description;
      targets.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.nlTarget === key)));
      if (key === 'window') {
        mark('farWindow');
        platform.classList.add('nl-seen');
        updateChoices();
      }
    }
    targets.forEach(button => button.addEventListener('click', () => examine(button.dataset.nlTarget)));
    platform.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      const rect = platform.getBoundingClientRect();
      pointLamp(100 * (event.clientX - rect.left) / rect.width, 100 * (event.clientY - rect.top) / rect.height);
    });
    platform.addEventListener('pointerleave', () => {
      const sight = sightings[focusedSight];
      pointLamp(sight ? sight[2] : 50, sight ? sight[3] : 52);
    });

    const secretButton = document.querySelector('[data-nl-ending="relief"]');
    const decision = byId('nl-decision');
    const ending = byId('nl-ending');
    const hasDuplicate = () => found('carbon') || found('punch') || found('farWindow') || found('reflection');
    function updateChoices() {
      const knowsReply = found('radioCode');
      secretButton.hidden = !(knowsReply && hasDuplicate());
      byId('nl-secret-hint').textContent = !secretButton.hidden
        ? 'You know the relief crew’s signal. You have seen the other service.'
        : knowsReply ? 'You remember the guard’s reply. But what can you show him from the other train?'
        : hasDuplicate() ? 'There is a reply that goes with a duplicate. The signalman may still have it on the wire.'
        : 'Something he has not asked for might also answer him.';
    }
    const endings = {
      fare: {
        number: 'Ticket retained',
        title: 'The return portion.',
        first: 'He bites the crescent out of the card. The little piece does not fall. It hangs in the air between you, a black hole in the shape of a fingernail.',
        last: 'In the opposite carriage, someone with your face folds a ticket and gets up. The inspector makes room for them. He does not make room for you.'
      },
      quiet: {
        number: 'Berth carried forward',
        title: 'The empty sleeper.',
        first: 'His punch closes on nothing. He draws the blanket carefully up to your chin and writes “unoccupied” on the glass.',
        last: 'At dawn a family takes the compartment. The little girl sits down where you are sitting. All the way to Valewick she complains that the cushion is breathing.'
      },
      relief: {
        number: 'Relief crew admitted',
        title: 'The spare guard.',
        first: 'Two knocks and a long scrape. The cap comes off. There is nothing in it but a warm hollow and the smell of someone else’s hair. He holds it out until you take it.',
        last: 'Your ticket carries you home. Your shadow does not come with you. On late nights at Bellweather, passengers still thank it for opening the door.'
      }
    };
    all('[data-nl-ending]').forEach(button => button.addEventListener('click', () => {
      const key = button.dataset.nlEnding;
      if (key === 'relief' && !(found('radioCode') && hasDuplicate())) return;
      const result = endings[key];
      const name = nameOnTicket();
      byId('nl-ending-number').textContent = result.number;
      byId('nl-ending-title').textContent = result.title;
      byId('nl-ending-line1').textContent = result.first;
      byId('nl-ending-line2').textContent = key === 'fare' && name
        ? 'In the opposite carriage, someone answers to “' + name + '” and stands. The inspector makes room for them. He does not make room for you.'
        : result.last;
      mark('ending', key);
      decision.hidden = true;
      ending.hidden = false;
      ending.focus({ preventScroll: true });
    }));
    byId('nl-reconsider').addEventListener('click', () => {
      ending.hidden = true;
      decision.hidden = false;
      updateChoices();
      decision.querySelector('button').focus();
    });
    byId('nl-replay').addEventListener('click', () => {
      if (window.Lark?.reset) {
        window.Lark.reset();
      } else {
        window.location.hash = '';
        window.location.reload();
      }
    });
    // Discoveries made in the daylight chapters can affect the later inspection.
    const refreshFromJourney = () => { inspect(); updateChoices(); };
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) refreshFromJourney();
      });
      observer.observe(byId('inspection'));
      observer.observe(byId('terminus'));
    }
    window.addEventListener('pageshow', refreshFromJourney);
    window.addEventListener('lark:booking', inspect);
    tune();
    refreshFromJourney();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNight, {once: true});
  else initNight();
})();
