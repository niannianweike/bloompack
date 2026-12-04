/* The experiments keep their own completion conditions, conclusions and quiz handlers. */
(function () {
  'use strict';

  const panel = document.querySelector('#winToast, #celebrate');
  const keep = panel.querySelector('#winKeepBtn, #winKeep, #celKeep, #winCloseBtn, #winClose');
  const again = panel.querySelector('#winAgainBtn, #winAgain, #celAgain, #winReplayBtn, #winReplay');
  const quiz = panel.querySelector('.win-quiz, .cel-quiz, .quiz-box');
  const conclusion = panel.querySelector('.win-concl, .cel-concl, .concl-box');
  const launch = document.createElement('button');
  launch.id = 'lessonReviewBtn';
  launch.className = 'tbtn';
  launch.type = 'button';
  launch.hidden = true;
  launch.textContent = '📖';
  launch.title = '实验结论与考题';
  launch.setAttribute('aria-label', launch.title);
  launch.setAttribute('aria-haspopup', 'dialog');
  launch.setAttribute('aria-controls', panel.id);
  launch.setAttribute('aria-expanded', 'false');
  document.body.append(launch);

  let summary = '';
  let open = false;
  let revision = 0;
  const suspended = [];
  panel.inert = true;
  panel.tabIndex = -1;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', launch.title);
  panel.removeAttribute('aria-live');
  panel.setAttribute('aria-hidden', 'true');

  function unlock(text) {
    summary = text;
    launch.hidden = false;
  }

  function suspendExperiment() {
    for (let node = panel; node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling !== node && !sibling.inert) {
          sibling.inert = true;
          suspended.push(sibling);
        }
      }
    }
  }

  function getConclusion() {
    return conclusion.textContent.trim().replace(/^\s*(?:✨\s*)?科学小结论\s*[：:]?\s*/, '');
  }

  function closeReview(restoreFocus) {
    if (!open) return;
    open = false;
    revision++;
    window.__xkVoice?.closeReview();
    for (const element of suspended.splice(0)) element.inert = false;
    panel.classList.remove('show', 'lesson-review-speaking');
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    launch.setAttribute('aria-expanded', 'false');
    quiz.inert = false;
    if (restoreFocus) launch.focus();
  }

  function reset() {
    closeReview(false);
    summary = '';
    launch.hidden = true;
  }

  launch.addEventListener('click', () => {
    if (open || launch.hidden) return;
    open = true;
    const current = ++revision;
    suspendExperiment();
    panel.inert = false;
    panel.setAttribute('aria-hidden', 'false');
    panel.classList.add('show', 'lesson-review-speaking');
    launch.setAttribute('aria-expanded', 'true');
    quiz.inert = true;
    panel.focus({preventScroll: true});
    window.__xkVoice?.playReview(getConclusion(), summary, () => {
      if (revision !== current) return;
      quiz.inert = false;
      panel.classList.remove('lesson-review-speaking');
    });
    if (!window.__xkVoice) {
      quiz.inert = false;
      panel.classList.remove('lesson-review-speaking');
    }
  });

  // Keep existing controls so each lesson can perform its own cleanup and reset.
  keep.addEventListener('click', () => closeReview(true), true);
  again.addEventListener('click', () => {
    reset();
    document.getElementById('resetBtn').focus();
  }, true);
  document.addEventListener('keydown', event => {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      keep.click();
    }
    if (event.key === 'Tab') {
      const buttons = [...panel.querySelectorAll('button')].filter(button => !button.disabled && !button.closest('[inert]'));
      const first = buttons[0], last = buttons.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  });
  new MutationObserver(() => {
    if (open && !panel.classList.contains('show')) closeReview(true);
  }).observe(panel, {attributes: true, attributeFilter: ['class']});

  window.__xkReview = {unlock, reset};
})();
