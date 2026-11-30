// Keep game state, ticket fields and player names independent from display language.
// Existing exhibits publish their English copy when they update. Localize just
// the changed text/labels in place so switching never recreates an exhibit.
(() => {
  const dictionary = window.LarkChinese;
  let language = 'zh-Hans';
  try { if (localStorage.getItem('larkspur.language') === 'en') language = 'en'; } catch {}
  const chinese = () => language !== 'en';
  const keyOf = value => value.trim().replace(/\s+/g, ' ');
  const lookup = value => dictionary[keyOf(value)] ?? value;
  const translate = raw => {
    if (!chinese()) return raw;
    const key = keyOf(raw);
    let result = dictionary[key];
    if (result === undefined) {
      let match;
      if ((match = key.match(/^“(.*)”$/u))) result = '“' + lookup(match[1]) + '”';
      else if ((match = raw.match(/^In the opposite carriage, someone answers to “(.*)” and stands\. The inspector makes room for them\. He does not make room for you\.$/u))) result = '对面车厢里，有人应了“' + match[1] + '”这个名字，站了起来。查票员侧身让他过。没有让你过。';
      else if (raw.startsWith('Passage reserved for ')) result = '已为“' + raw.slice(21) + '”留好铺位。';
      else if ((match = key.match(/^(\d+) (?:kHz|kilohertz)(?:, (.+))?$/))) result = match[1] + ' 千赫' + (match[2] ? '，' + lookup(match[2]) : '');
      else if ((match = key.match(/^([\d,]+) ft$/))) result = match[1] + ' 英尺';
      else if ((match = key.match(/^(?:(\d+:\d+) \/ )?Mile (\d+)$/))) result = (match[1] ? match[1] + ' ／ ' : '') + '第 ' + match[2] + ' 英里';
      else if (key.includes(' · ') && key.includes(' passenger')) result = key.split(' · ').map(lookup).join(' · ');
      else {
        for (const suffix of ['The next passenger has signed for this already.', 'I have been retired for thirty years.']) {
          if (key.endsWith(' ' + suffix)) result = lookup(key.slice(0, -suffix.length).trimEnd()) + lookup(suffix);
        }
      }
    }
    return result === undefined ? raw : raw.replace(/\S[\s\S]*\S|\S/u, () => result);
  };
  window.LarkLanguage = { translate, chinese };
  const sources = new WeakMap();
  const labels = ['aria-label', 'aria-valuetext', 'alt', 'placeholder'];
  function display(node, field, value, set) {
    let records = sources.get(node);
    if (!records) { records = new Map(); sources.set(node, records); }
    const last = records.get(field);
    const original = last && value === last.output ? last.original : value;
    const output = translate(original);
    records.set(field, {original, output});
    if (output !== value) set(output);
  }
  function render(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!node.data.trim() || node.parentElement?.closest('script, style, svg, [data-language], [data-verbatim]')) return;
      display(node, 'text', node.data, v => { node.data = v; });
    } else if (node.nodeType === Node.ELEMENT_NODE && !node.matches('script,style,svg,[data-language],[data-verbatim]')) {
      for (const attr of labels) if (node.hasAttribute(attr)) display(node, attr, node.getAttribute(attr), v => node.setAttribute(attr,v));
      for (const child of node.childNodes) render(child);
    }
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(render);
      else if (record.type === 'attributes') {
        const el = record.target, attr = record.attributeName;
        if (!el.hasAttribute('data-language') && el.hasAttribute(attr)) display(el,attr,el.getAttribute(attr),v=>el.setAttribute(attr,v));
      } else render(record.target);
    }
  });
  function refresh() {
    document.documentElement.lang = language;
    document.title = translate('The Larkspur Line — Alpine Railway Company');
    document.querySelector('meta[name="description"]').content = chinese() ? '登上飞燕草铁道，从谷溪穿越群山前往钟岭。探索沿线风景，预订夜间卧铺。' : 'Travel the Larkspur Line, an independent alpine railway between Valewick and Bellweather. Explore the route and reserve your passage.';
    render(document.body);
    document.querySelectorAll('[data-language]').forEach(button => {
      button.textContent = chinese() ? 'English' : '简体中文';
      button.lang = chinese() ? 'en' : 'zh-Hans';
      button.setAttribute('aria-label', chinese() ? 'Switch to English' : '切换至简体中文');
    });
  }
  document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click', () => {
    const anchor = document.elementFromPoint(innerWidth*.45, innerHeight*.45)?.closest('p,h1,h2,h3,figure,section');
    const top = anchor?.getBoundingClientRect().top;
    language = chinese() ? 'en' : 'zh-Hans';
    try { localStorage.setItem('larkspur.language',language); } catch {}
    refresh();
    if (anchor && scrollY > 100 && !document.querySelector('dialog[open]')) scrollBy(0,anchor.getBoundingClientRect().top-top);
    window.dispatchEvent(new Event('lark:language'));
  }));
  refresh();
  observer.observe(document.body, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:labels});
})();
