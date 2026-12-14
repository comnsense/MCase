'use strict';

(() => {
  const button = document.getElementById('translate-page');
  const status = document.getElementById('translation-status');
  const languages = {sourceLanguage: 'bg', targetLanguage: 'en'};
  const initialLang = document.documentElement.lang;
  const sourceText = new Map();
  const translations = new Map();
  const cyrillic = /[\u0400-\u052f]/u;
  const excluded = 'script, style, noscript, template, svg, textarea, [translate="no"]';
  let translator;
  let activeRun;
  let scheduled;

  function showStatus(message, lang = 'bg') {
    status.textContent = message;
    status.lang = lang;
    status.hidden = !message;
  }

  function setButton(english) {
    button.textContent = english ? 'BG' : 'EN';
    button.setAttribute('aria-label', english ? 'Show the Bulgarian original' : 'Преведи на английски');
    button.setAttribute('aria-pressed', String(english));
  }

  function collectText() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || !cyrillic.test(node.data) || parent.closest(excluded)) {
          return NodeFilter.FILTER_REJECT;
        }
        const visibleElement = parent.closest('select') || parent;
        return visibleElement.getClientRects().length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  const observer = new MutationObserver(records => {
    const changed = records.some(({target}) =>
      !status.contains(target) && !button.contains(target) &&
      (!sourceText.has(target) || sourceText.get(target).english !== target.data)
    );
    if (!activeRun || !changed) return;
    if (activeRun.pending) activeRun.changed = true;
    else schedule();
  });

  function schedule() {
    clearTimeout(scheduled);
    scheduled = setTimeout(translateVisibleText, 80);
  }

  async function translateVisibleText() {
    const run = activeRun;
    if (!run || run.pending) return;
    run.pending = true;
    run.changed = false;
    for (const node of sourceText.keys()) {
      if (!node.isConnected) sourceText.delete(node);
    }
    try {
      for (const node of collectText()) {
        const current = node.data;
        if (!node.isConnected || sourceText.get(node)?.english === current) continue;
        const text = current.trim();
        let english = translations.get(text);
        if (!english) {
          english = (await translator.translate(text, {signal: run.controller.signal})).trim();
          if (run !== activeRun) return;
          translations.set(text, english);
        }
        if (!node.isConnected || node.data !== current || !english) continue;
        const option = node.parentElement.closest('option');
        if (option && !option.hasAttribute('value')) option.value = option.value;
        const translated = current.replace(text, () => english);
        if (translated !== current) {
          sourceText.set(node, {original: current, english: translated});
          node.data = translated;
        }
      }
      showStatus('Machine translation. Check the Bulgarian original for clinical details.', 'en');
    } catch (error) {
      if (run === activeRun) showStatus('Преводът е прекъснат. Изберете BG, после EN, за да опитате отново.');
    } finally {
      run.pending = false;
      if (run === activeRun && run.changed && status.lang === 'en') schedule();
    }
  }

  function restoreOriginal() {
    activeRun.controller.abort();
    activeRun = undefined;
    clearTimeout(scheduled);
    observer.disconnect();
    for (const [node, {original, english}] of sourceText) {
      if (node.isConnected && node.data === english) node.data = original;
    }
    sourceText.clear();
    document.documentElement.lang = initialLang;
    showStatus('');
    setButton(false);
  }

  button.addEventListener('click', async () => {
    if (activeRun) {
      restoreOriginal();
      return;
    }
    if (!('Translator' in self)) {
      showStatus('За превод от бутона отворете сайта в актуален Chrome на компютър.');
      return;
    }
    button.disabled = true;
    showStatus('Подготовка на английския превод…');
    try {
      if (!translator) {
        translator = await Translator.create({...languages, monitor(download) {
          download.addEventListener('downloadprogress', event => {
            showStatus('Изтегляне на езиковия пакет · ' + Math.round(event.loaded * 100) + '%');
          });
        }});
      }
      activeRun = {controller: new AbortController(), pending: false};
      document.documentElement.lang = 'en';
      setButton(true);
      observer.observe(document.body, {subtree: true, childList: true, characterData: true,
        attributes: true, attributeFilter: ['hidden', 'open', 'class', 'style']});
      schedule();
    } catch (error) {
      showStatus('Преводът е недостъпен в момента. Проверете настройките на Chrome и опитайте отново.');
    } finally {
      button.disabled = false;
    }
  });
  button.hidden = false;
})();
