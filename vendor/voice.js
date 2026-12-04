/* 离线豆包语音：匹配本地录音，按操作节奏安排播放。 */
(function () {
  'use strict';

  var curAudio = null;
  var activeKey = '';
  var pending = null;
  var timer = 0;
  var generation = 0;
  var quietUntil = 0;
  var lastInput = -Infinity;
  var lastManualClick = -Infinity;
  var lastKey = '';
  var lastStartedAt = -Infinity;
  var reviewOpen = false;
  var reviewFinished = null;
  var CLIP_GAP = 300;
  var RAPID_INPUT = 340;
  var QUIET_AFTER_INPUT = 460;

  function normText(raw) {
    return String(raw || '')
      .replace(/<[^>]+>/g, '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
      .replace(/[①②③④⑤⑥⑦⑧⑨⑩✦★☆✓✔✗✘▶↺🔊]/g, '')
      .replace(/[「」『』【】《》“”"']/g, '')
      .replace(/[·•]/g, '，')
      .replace(/\s+/g, '')
      .replace(/[，,、]+/g, '，')
      .replace(/[。！!？?；;：:]+$/g, '')
      .trim();
  }

  // 针对极少数台词精修后改动较大的同课引导句，精准映射到同课已预录的豆包原声
  var ALIAS_MAP = {
    '小勺已舀起食盐！把小勺拖到杯上方松手倒进去吧': '第1步：拖或点左侧的食盐碗或小勺，把白色食盐倒入杯',
    '小勺已舀起白糖！把小勺拖到杯上方松手倒进去吧': '第5步：再来对比白糖！拖或点左侧的白糖碗倒入杯',
    '很好！再点草坪边的大温度计看温度，或直接拖对应季节木牌进?槽': '很好！再点草坪边的大温度计，看看红色液柱是高还是低',
    '再点公园里的小朋友看穿衣打扮，或直接拖正确木牌进?槽': '再点公园里的小朋友，看看他穿着什么衣服在玩什么',
    '第3步：拖起或点木质牙签到鼓鼓的保鲜袋上，扎一个小孔': '第3步：拖或点3D牙签在鼓鼓的袋身上扎一个小孔',
    '冬天零下3度，小农夫已经穿上厚蓝羽绒服，系上红围巾保暖啦': '冬天零下3度，小朋友已经穿上厚棉衣，戴上围巾和毛线帽保暖啦',
    '第1关（盲猜）：点大树，温度计和小朋友看线索，看懂也可直接拖木牌进?槽': '集齐线索后，把桌前木牌放进?门牌槽',
    '第2关（盲猜）：点大树，温度计和小朋友看线索，看懂也可直接拖木牌进?槽': '集齐线索后，把桌前木牌放进?门牌槽',
    '第3关（盲猜）：点大树，温度计和小朋友看线索，看懂也可直接拖木牌进?槽': '集齐线索后，把桌前木牌放进?门牌槽',
    '第4关（盲猜）：点大树，温度计和小朋友看线索，看懂也可直接拖木牌进?槽': '集齐线索后，把桌前木牌放进?门牌槽'
  };

  // 保留原标点，动态规划匹配相邻已预录豆包片段
  function resolveSequence(text, map) {
    var parts = String(text).match(/[^。！？!?；;：:\s]+[。！？!?；;：:\s]*/g) || [];
    if (!parts.length || parts.length > 16) return null;
    var queues = new Array(parts.length + 1);
    queues[parts.length] = [];
    for (var start = parts.length - 1; start >= 0; start--) {
      var phrase = '';
      for (var end = start; end < parts.length; end++) {
        phrase += parts[end];
        var nk = normText(phrase);
        var clip = map[nk] || (ALIAS_MAP[nk] && map[ALIAS_MAP[nk]]);
        if (clip && queues[end + 1]) {
          queues[start] = [clip].concat(queues[end + 1]);
        }
      }
    }
    return queues[0] || null;
  }

  function resolveClips(text) {
    var map = window.__XK_AUDIO_MAP;
    if (!map || !text) return null;
    var key = normText(text);
    var direct = map[key] || (ALIAS_MAP[key] && map[ALIAS_MAP[key]]);
    return direct ? [direct] : resolveSequence(text, map);
  }

  // Speak one concrete instruction from the supplied guide using its existing recording.
  function resolveShortClip(text) {
    var map = window.__XK_AUDIO_MAP;
    if (!map) return null;
    var sentences = String(text).split(/[。！？!?；;\n]+/);
    var candidates = [normText(text)].concat(
      sentences.map(normText),
      String(text).split(/[。！？!?；;，、,：:\n]+/).map(normText)
    );
    var heading = /^(?:第[一二三四五六七八九十\d]+(?:步|关|站)|最后一步|(?:实验|阶段)[一二三四五六\d]+)(?:[（(][^）)]*[）)])?[:：，]/;
    var transition = /^(?:(?:请|先|再|接下来|现在|继续|最后|试着|必须|依次|同时)[，：]?)*/;
    var action = /^(?:点|拖|选|把|按|用|拿|向|往|拉|滑|转|移|放|松手|轻触|观察|对比|尝试|给|将|找|猜|打开|关闭|切换|长按|左右|上下|双击|调|换|拨|保持|沿着|对准)/;
    var commentary = /太棒|真棒|恭喜|做得好|答对|答错|中奖了|小红花|别着急|加油|小朋友|欢迎|演示|因此|这是因为|这说明|秘密|原来|揭秘|惊喜|完全正确/;

    function isInstruction(key) {
      return key && key.length <= 64 && !commentary.test(key) &&
        key.split(/[。！？!?；;]/).every(function (part) {
          return !part || (!/[的把将]$/.test(part) && action.test(part.replace(heading, '').replace(transition, '')));
        });
    }

    for (var i = 0; i < candidates.length; i++) {
      var key = candidates[i];
      if (!isInstruction(key)) continue;
      if (map[key]) return map[key];
      var alias = ALIAS_MAP[key];
      if (isInstruction(alias) && map[alias]) return map[alias];
    }
    return null;
  }

  function cutPlayback() {
    generation++;
    activeKey = '';
    if (!curAudio) return;
    curAudio.onended = null;
    curAudio.onerror = null;
    curAudio.pause();
    curAudio = null;
    quietUntil = Math.max(quietUntil, performance.now() + CLIP_GAP);
  }

  function finishReview() {
    var finished = reviewFinished;
    reviewFinished = null;
    if (finished) finished();
  }

  function stop() {
    clearTimeout(timer);
    pending = null;
    cutPlayback();
    finishReview();
  }

  function startClip(request, index, token) {
    if (generation !== token) return;
    var audio = new Audio(request.path + request.files[index]);
    curAudio = audio;

    function advance() {
      if (generation !== token || curAudio !== audio) return;
      curAudio = null;
      quietUntil = performance.now() + CLIP_GAP;
      if (pending || index + 1 === request.files.length) {
        activeKey = '';
        if (request.review) finishReview();
        schedulePending();
      } else {
        timer = setTimeout(function () { startClip(request, index + 1, token); }, CLIP_GAP);
      }
    }

    audio.onended = advance;
    audio.onerror = advance;
    var playback = audio.play();
    if (playback) playback.catch(advance);
  }

  function schedulePending() {
    clearTimeout(timer);
    if (!pending || curAudio) return;
    function startPending() {
      if (!pending || curAudio) return;
      var request = pending;
      pending = null;
      activeKey = lastKey = request.key;
      lastStartedAt = performance.now();
      startClip(request, 0, ++generation);
    }

    var delay = quietUntil - performance.now();
    if (delay > 0) timer = setTimeout(startPending, delay);
    else startPending();
  }

  function speak(text, basePath) {
    var options = basePath && typeof basePath === 'object' ? basePath : {};
    if (!options.guidance || options.mute || !text || reviewOpen) return false;
    var key = normText(text);
    var now = performance.now();
    var manual = options.manual || now - lastManualClick < 140;
    if (!manual) {
      if (key === activeKey || key === (pending && pending.key) ||
          (key === lastKey && now - lastStartedAt < 2500)) return true;
      if (curAudio || pending || (now < lastStartedAt + 1000 && now >= quietUntil)) return false;
    }
    var file = resolveShortClip(text);
    if (!file && manual) {
      var visibleGuide = document.getElementById('guideTxt');
      if (visibleGuide) file = resolveShortClip(visibleGuide.textContent);
    }
    if (manual) stop();
    if (!file) {
      if (manual) document.dispatchEvent(new Event('xk-voice-unavailable'));
      return false;
    }
    pending = {
      key: key,
      path: (typeof basePath === 'string' && basePath) || options.basePath || '../audio/',
      files: [file]
    };
    // A new instruction supersedes any unplayed fragments of an older instruction.
    schedulePending();
    return true;
  }

  function noteInteraction(event) {
    var target = event.target;
    if (!target.closest || target.closest('#notes, #lessonHintToggle, #pyBtn')) return;
    var now = performance.now();
    if (reviewOpen) return;
    if (event.type === 'click' && target.closest('#demoBtn')) stop();
    if (target.closest('#voiceBtn, #guideBar, #guideBtn')) {
      if (event.type === 'click') lastManualClick = now;
      return;
    }
    if (event.type === 'click') {
      if (event.detail > 0) return; // Pointer clicks were already counted on pointerdown.
    }
    var rapid = now - lastInput < RAPID_INPUT;
    lastInput = now;
    if (!rapid) return;
    cutPlayback();
    pending = null;
    clearTimeout(timer);
    quietUntil = now + QUIET_AFTER_INPUT;
  }

  function exactClips(text) {
    var map = window.__XK_AUDIO_MAP;
    if (!text || !map) return [];
    var key = normText(text);
    return map[key] ? [map[key]] : resolveSequence(text, map) || [];
  }

  function playReview(conclusion, summary, finished) {
    stop();
    reviewOpen = true;
    reviewFinished = finished;
    var clips = exactClips(conclusion);
    // Some older recordings are stored as a summary. Only use matching scientific text.
    if (!clips.length) {
      var conclusionKey = normText(conclusion);
      clips = String(summary || '').split(/[。！？!?；;\n]+/).map(function (line) {
        return normText(line.replace(/^\s*科学小结论[：:]\s*/, ''));
      }).filter(function (line) {
        return line.length >= 12 && conclusionKey.includes(line);
      }).reduce(function (files, line) {
        return files.concat(exactClips(line));
      }, []);
    }
    if (!clips.length) {
      finishReview();
      return;
    }
    pending = {key: 'lesson-review', path: '../audio/', files: clips, review: true};
    schedulePending();
  }

  function closeReview() {
    reviewOpen = false;
    stop();
  }

  document.addEventListener('pointerdown', noteInteraction, true);
  document.addEventListener('input', noteInteraction, true);
  document.addEventListener('click', noteInteraction, true);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
  });

  window.__xkVoice = {
    speak: speak,
    stop: stop,
    playReview: playReview,
    closeReview: closeReview,
    isPlaying: function () { return !!(activeKey || pending); },
    resolveClips: resolveClips,
    normText: normText
  };
})();
