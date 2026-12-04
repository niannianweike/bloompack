(function () {
  'use strict';

  const guide = document.getElementById('guideBar');
  const voiceButton = document.getElementById('voiceBtn');
  const toolbar = voiceButton && voiceButton.closest('#hudTR, .tools');
  const transient = '.fword, .float-msg, #labels .word';
  const feedback = document.createElement('div');
  feedback.id = 'lessonFeedback';
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-atomic', 'true');
  const mark = document.createElement('span');
  mark.setAttribute('aria-hidden', 'true');
  const announcement = document.createElement('span');
  announcement.className = 'lesson-feedback-announcement';
  feedback.append(mark, announcement);
  document.body.append(feedback);
  let feedbackTimer;

  function interpretFeedback(element) {
    // Ruby annotations are pronunciation, not part of the result text.
    const copy = element.querySelector('rt') ? element.cloneNode(true) : element;
    if (copy !== element) copy.querySelectorAll('rt, rp').forEach(node => node.remove());
    const text = copy.textContent.trim();

    if (/^(?:❌|✗|✘|×|(?:答|选|放|判|配|猜|分|摆|判断)错|不正确|不太对|不对[哦啦啊！!，,]|错误)/.test(text) ||
        element.matches('.bad, .wrong, .incorrect')) return 'incorrect';
    if (/^(?:✅|✔|✓|正确|(?:答|选|放|判|配|猜|分|摆|匹配|推断)对|(?:判断|匹配|推断)正确)/.test(text) ||
        element.matches('.ok, .correct')) return 'correct';
    if (/^(?:⚠|🚨)/.test(text) || element.classList.contains('warn')) return 'warning';
    if (/^[+−-]?\d+(?:\.\d+)?\s*(?:%|℃|°C|°|秒|毫秒|克|千克|毫米|厘米|米|毫升|升|牛顿|分贝|dB|mL|m\/s|[gs]|cm|mm|kg|N)$/.test(text)) {
      element.dataset.lessonMeasurement = '';
    }
    return '';
  }

  function showFeedback(result) {
    feedback.dataset.result = result;
    mark.textContent = result === 'correct' ? '✓' : result === 'incorrect' ? '×' : '!';
    announcement.textContent = result === 'correct' ? '正确' : result === 'incorrect' ? '不正确' : '注意';
    if (feedback.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      feedback.getAnimations().forEach(animation => animation.cancel());
      feedback.animate(
        [{opacity: 0, transform: 'scale(.78)'}, {opacity: 1, transform: 'scale(1.08)'}, {opacity: 1, transform: 'scale(1)'}],
        {duration: 210, easing: 'ease-out'}
      );
    }
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      delete feedback.dataset.result;
      announcement.textContent = '';
    }, 850);
  }

  new MutationObserver(records => {
    let result = '';
    function read(element) {
      const next = interpretFeedback(element);
      if (next) {
        element.classList.add('lesson-feedback-replaced');
        result = next;
      }
    }
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(transient)) read(node);
        else if (node.childElementCount) node.querySelectorAll(transient).forEach(read);
      }
    }
    if (result) showFeedback(result);
  }).observe(document.body, {childList: true, subtree: true});

  if (!guide || !toolbar) return;
  const hint = document.createElement('button');
  hint.id = 'lessonHintToggle';
  hint.className = 'tbtn';
  hint.type = 'button';
  hint.textContent = '提示';
  hint.setAttribute('aria-controls', guide.id);
  hint.setAttribute('aria-expanded', 'false');
  toolbar.append(hint);
  document.body.classList.add('compact-lesson');

  const title = document.querySelector('#hudTL, .chip');
  function positionGuide() {
    const titleBottom = title ? title.getBoundingClientRect().bottom : 0;
    document.body.style.setProperty('--lesson-toolbar-top', Math.ceil(titleBottom + 6) + 'px');
    const bottom = Math.max(titleBottom, toolbar.getBoundingClientRect().bottom);
    document.body.style.setProperty('--lesson-guide-top', Math.ceil(bottom + 8) + 'px');
  }
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(positionGuide);
    observer.observe(toolbar);
    if (title) observer.observe(title);
  }
  window.addEventListener('resize', positionGuide);
  positionGuide();

  function showGuide(open) {
    document.body.classList.toggle('show-lesson-guide', open);
    hint.setAttribute('aria-expanded', String(open));
  }
  document.addEventListener('xk-voice-unavailable', () => showGuide(true));
  hint.addEventListener('click', () => showGuide(hint.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && hint.getAttribute('aria-expanded') === 'true') {
      showGuide(false);
      hint.focus();
    }
  });
})();
