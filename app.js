var LEVEL_CONFIGS = [
  {
    num: 1,
    name: "Understanding Hunger",
    introNarration: "Welcome to Level 1! Let's explore why growing food at home is one of the most powerful ways to fight hunger.",
    question: {
      text: "What are some of the biggest reasons growing food at home helps fight hunger?",
      options: ["It can be very cheap to grow food", "Higher nutritional value", "Control chemical use", "All of the above"],
      correctIndex: 3,
      hint: "Think about it \u2014 each of the first three options sounds like a real benefit of growing food at home. Could they all be true?",
      infoTitle: "Growing Food at Home",
      infoFacts: [
        "Home gardens can produce vegetables for as little as R2\u2013R5 per kg, compared to R15\u2013R40 at shops.",
        "Fresh, home-grown produce retains more vitamins and minerals because it goes straight from soil to plate.",
        "When you grow your own food, you decide what goes on it \u2014 no harmful pesticides or chemicals.",
        "Community and home food gardens are a key strategy recommended by the UN to fight food insecurity.",
        "South Africa has over 13 million people who are food insecure \u2014 home gardens can make a real difference."
      ]
    },
    correctFeedback: "Correct! You earned 10 points.",
    wrongFeedback: "Not quite \u2014 try again!",
    insightQuestion: "I am interested in learning about food security.",
    media: {
      questionVideo: "host-question-v2.mp4",
      questionAudio: "host-question-audio.mp3",
      optionCues: [14.3, 21.6, 29.6, 34.3],
      correctVideo: "correct-answer-v2.mp4",
      wrongVideo: "wrong-answer-v2.mp4"
    }
  },
];

var LEVEL_NAMES = [
  "Understanding Hunger", "Growing at Home", "Soil & Compost", "Water Wise Growing",
  "Nutrition Basics", "Recycling & Planters", "Community Food Systems",
  "Climate Smart Farming", "Household Food Security", "Becoming a Food Hero"
];

var score = 100;
var currentLevel = 0;
var unlockedLevels = 1;
var selectedOption = null;
var answerSubmitted = false;
var hintUsed = false;
var insightValue = 3;
var narrationAudio = null;
var maxScore = 100 + (10 * LEVEL_CONFIGS.length);

var audioMgr = {
  bgMusic: null,
  sfxAudio: null,
  _muted: false,
  _bgPlaying: false,
  _ducked: false,
  _fadeInterval: null,
  BG_VOLUME: 0.15,
  DUCKED_VOLUME: 0.03,

  _unlocked: false,
  _pendingPlay: null,
  init: function() {
    try { this._muted = localStorage.getItem("zhq_music_muted") === "true"; } catch(e) {}
    var self = this;
    function unlock() {
      if (self._unlocked) return;
      self._unlocked = true;
      if (self._pendingPlay) { self._pendingPlay(); self._pendingPlay = null; }
      document.removeEventListener('click', unlock, true);
      document.removeEventListener('touchstart', unlock, true);
    }
    document.addEventListener('click', unlock, true);
    document.addEventListener('touchstart', unlock, true);
  },
  get muted() { return this._muted; },
  setMuted: function(val) {
    this._muted = val;
    try { localStorage.setItem("zhq_music_muted", String(val)); } catch(e) {}
    if (val) { this.stopAll(); }
  },
  toggleMute: function() {
    this.setMuted(!this._muted);
    var btn = document.getElementById('musicToggle');
    if (btn) btn.textContent = this._muted ? 'Music Off' : 'Music On';
    return this._muted;
  },
  playBackground: function() {
    this._playBgTrack('media/music/question-suspense.mp3', this._ducked ? this.DUCKED_VOLUME : this.BG_VOLUME);
  },
  stopBackground: function() {
    this._bgPlaying = false;
    if (this._fadeInterval) { clearInterval(this._fadeInterval); this._fadeInterval = null; }
    if (this.bgMusic) { this.bgMusic.pause(); this.bgMusic.currentTime = 0; }
    this._ducked = false;
  },
  duck: function() {
    if (!this.bgMusic || !this._bgPlaying || this._ducked) return;
    this._ducked = true;
    this._fadeTo(this.DUCKED_VOLUME);
  },
  unduck: function() {
    if (!this.bgMusic || !this._bgPlaying || !this._ducked) return;
    this._ducked = false;
    this._fadeTo(this.BG_VOLUME);
  },
  _fadeTo: function(target) {
    var self = this;
    if (this._fadeInterval) clearInterval(this._fadeInterval);
    if (!this.bgMusic) return;
    var steps = 10, current = this.bgMusic.volume, delta = (target - current) / steps, step = 0;
    this._fadeInterval = setInterval(function() {
      step++;
      if (!self.bgMusic || step >= steps) {
        if (self.bgMusic) self.bgMusic.volume = target;
        if (self._fadeInterval) clearInterval(self._fadeInterval);
        self._fadeInterval = null;
        return;
      }
      self.bgMusic.volume = Math.max(0, Math.min(1, current + delta * step));
    }, 30);
  },
  _currentBgPath: 'media/music/question-suspense.mp3',
  _playBgTrack: function(path, vol) {
    if (this._muted) return;
    var self = this;
    if (!this._unlocked) {
      this._pendingPlay = function() { self._playBgTrack(path, vol); };
      return;
    }
    if (this._currentBgPath !== path || !this.bgMusic) {
      this.stopBackground();
      this.bgMusic = new Audio(path);
      this.bgMusic.loop = true;
      this.bgMusic.volume = vol || this.BG_VOLUME;
      this._currentBgPath = path;
    }
    this._bgPlaying = true;
    this.bgMusic.currentTime = 0;
    this.bgMusic.play().catch(function(){});
  },
  playLevelIntroLoop: function() {
    this._playBgTrack('media/music/level_intro_loop.mp3', this.BG_VOLUME);
  },
  playSfx: function(type) {
    if (this._muted) return;
    var paths = {
      correct: "media/music/correct_answer.mp3",
      incorrect: "media/music/incorrect_answer.mp3",
      level_select: "media/music/level_select.mp3"
    };
    if (!paths[type]) return;
    if (this.sfxAudio) { this.sfxAudio.pause(); this.sfxAudio = null; }
    this.sfxAudio = new Audio(paths[type]);
    this.sfxAudio.volume = 0.6;
    this.sfxAudio.play().catch(function(){});
  },
  stopSfx: function() {
    if (this.sfxAudio) { this.sfxAudio.pause(); this.sfxAudio = null; }
  },
  stopAll: function() {
    this.stopBackground();
    this.stopSfx();
  }
};
audioMgr.init();

function getLevelConfig() { return LEVEL_CONFIGS[currentLevel] || LEVEL_CONFIGS[0]; }

function stopAllMedia() {
  _clearSafeVideoTimers();
  var ids = ['introVideo_player', 'rulesVideo_player', 'questionVideo', 'correctVideo_player', 'wrongVideo_player', 'aboutVideo', 'levelIntroVideo'];
  ids.forEach(function(id) {
    var el = document.getElementById(id);
    if (el) { el.pause(); el.currentTime = 0; el.onended = null; el.ontimeupdate = null; el.onerror = null; }
  });
  if (narrationAudio) { narrationAudio.pause(); narrationAudio = null; }
  audioMgr.stopAll();
}

function toggleMusic() {
  audioMgr.toggleMute();
}

function trackEvent(action, category, label, value) {
  if (typeof gtag === 'function') {
    var params = { event_category: category };
    if (label) params.event_label = label;
    if (value !== undefined) params.value = value;
    gtag('event', action, params);
  }
}

function showScreen(id) {
  stopAllMedia();
  document.querySelectorAll(".screen").forEach(function(screen) { screen.classList.remove("active"); });
  var el = document.getElementById(id);
  if (el) el.classList.add("active");
  window.scrollTo(0, 0);
}

function updateScoreBadge() {
  var badge = document.getElementById("currentScore");
  if (badge) badge.textContent = score + " pts";
}

function renderLevelSelect() {
  var container = document.getElementById('levelList');
  if (!container) return;
  container.innerHTML = '';
  for (var i = 0; i < LEVEL_NAMES.length; i++) {
    var num = i + 1;
    var isUnlocked = num <= unlockedLevels && i < LEVEL_CONFIGS.length;
    var isPlayable = i < LEVEL_CONFIGS.length;
    var div = document.createElement('div');
    if (isUnlocked) {
      div.className = 'level-card unlocked';
      div.innerHTML = '<div class="level-num">' + num + '</div><div class="level-info"><p class="level-name">' + LEVEL_NAMES[i] + '</p><span class="level-badge play">Play Now</span></div><span class="level-arrow">&#9654;</span>';
      div.onclick = (function(n) { return function() { startLevel(n); }; })(num);
    } else {
      div.className = 'level-card locked';
      div.innerHTML = '<div class="level-num">' + num + '</div><div class="level-info"><p class="level-name">' + LEVEL_NAMES[i] + '</p><span class="level-badge locked">' + (isPlayable ? 'Locked' : 'Coming Soon') + '</span></div><span class="level-lock">&#128274;</span>';
    }
    container.appendChild(div);
  }
}

function renderQuestion() {
  var config = getLevelConfig();
  var qCounter = document.getElementById('qCounter');
  if (qCounter) qCounter.textContent = 'Level ' + config.num + ' of ' + LEVEL_NAMES.length;
  var qText = document.getElementById('questionText');
  if (qText) qText.textContent = config.question.text;
  var optContainer = document.getElementById('optionsContainer');
  if (optContainer) {
    optContainer.innerHTML = '';
    var letters = ['A', 'B', 'C', 'D'];
    for (var i = 0; i < config.question.options.length; i++) {
      var btn = document.createElement('button');
      btn.className = 'option-btn seq-hidden';
      btn.id = 'opt-' + i;
      btn.setAttribute('data-testid', 'button-option-' + i);
      btn.onclick = (function(idx) { return function() { selectAnswer(idx); }; })(i);
      btn.innerHTML = '<div class="option-letter" id="letter-' + i + '">' + letters[i] + '</div><span>' + config.question.options[i] + '</span>';
      optContainer.appendChild(btn);
    }
  }
  var hintText = document.getElementById('hintText');
  if (hintText) hintText.textContent = config.question.hint;
  var infoTitle = document.getElementById('infoTitle');
  if (infoTitle) infoTitle.textContent = config.question.infoTitle;
  var infoFacts = document.getElementById('infoFacts');
  if (infoFacts) {
    infoFacts.innerHTML = '';
    config.question.infoFacts.forEach(function(fact) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="fact-check">\u2714</span><span>' + fact + '</span>';
      infoFacts.appendChild(li);
    });
  }
}

function renderLevelIntro() {
  var config = getLevelConfig();
  var title = document.getElementById('levelIntroTitle');
  if (title) title.textContent = config.name;
  var num = document.getElementById('levelIntroNum');
  if (num) num.textContent = 'Level ' + config.num;
  var narration = document.getElementById('levelIntroNarration');
  if (narration) narration.textContent = '"' + config.introNarration + '"';
  var vidWrap = document.getElementById('levelIntroVideoWrap');
  var vid = document.getElementById('levelIntroVideo');
  var btn = document.getElementById('unmuteLevelIntroBtn');
  if (config.media.intro) {
    if (vidWrap) vidWrap.style.display = '';
    if (vid) { vid.src = config.media.intro; vid.muted = true; vid.load(); }
    if (btn) btn.style.display = '';
    if (vid) {
      function tryPlay() {
        var p = vid.play();
        if (p && p.then) p.catch(function(){});
      }
      if (vid.readyState >= 2) tryPlay();
      else vid.addEventListener('canplay', function h() { vid.removeEventListener('canplay', h); tryPlay(); });
    }
  } else {
    if (vidWrap) vidWrap.style.display = 'none';
  }
}

function unmuteLevelIntroVideo() {
  var vid = document.getElementById('levelIntroVideo');
  var btn = document.getElementById('unmuteLevelIntroBtn');
  if (vid && btn) { vid.muted = false; vid.currentTime = 0; vid.play(); btn.style.display = 'none'; }
}

function renderInsight() {
  var config = getLevelConfig();
  var q = document.getElementById('insightQuestionText');
  if (q) q.textContent = '"' + config.insightQuestion + '"';
  insightValue = 3;
  updateInsightUI();
  var form = document.getElementById('insightForm');
  var thanks = document.getElementById('insightThanks');
  if (form) form.style.display = '';
  if (thanks) thanks.style.display = 'none';
}

function updateInsightUI() {
  var labels = ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"];
  for (var i = 1; i <= 5; i++) {
    var btn = document.getElementById('insight-' + i);
    if (btn) {
      btn.className = 'insight-btn' + (i === insightValue ? ' active' : '');
    }
  }
  var label = document.getElementById('insightLabel');
  if (label) label.textContent = labels[insightValue - 1];
}

function selectInsight(val) {
  insightValue = val;
  updateInsightUI();
}

function submitInsight() {
  var form = document.getElementById('insightForm');
  var thanks = document.getElementById('insightThanks');
  if (form) form.style.display = 'none';
  if (thanks) thanks.style.display = '';
  var nextLevel = currentLevel + 1;
  if (nextLevel < LEVEL_CONFIGS.length) {
    unlockedLevels = Math.max(unlockedLevels, nextLevel + 1);
  }
  setTimeout(function() {
    var miniGameLevels = { 1: 'veggie-heroes', 4: 'budget-hero', 7: 'climate-response' };
    if (miniGameLevels[currentLevel] && nextLevel < LEVEL_CONFIGS.length) {
      launchMiniGame(nextLevel, miniGameLevels[currentLevel]);
    } else if (nextLevel < LEVEL_CONFIGS.length) {
      currentLevel = nextLevel;
      selectedOption = null;
      answerSubmitted = false;
      hintUsed = false;
      renderLevelIntro();
      audioMgr.playLevelIntroLoop();
      showScreen('levelIntro');
    } else {
      showScore();
    }
  }, 1500);
}

function updateMiniGameScore() {
  var el = document.getElementById('miniGameScore');
  if (el) el.textContent = score + ' pts';
}

function showBonusOverlay(bonus, callback) {
  var overlay = document.createElement('div');
  overlay.className = 'bonus-overlay';
  overlay.innerHTML =
    '<div class="bonus-overlay-icon">+' + bonus + '</div>' +
    '<div class="bonus-overlay-text">' + bonus + ' Bonus Points!</div>' +
    '<div class="bonus-overlay-sub">Score: ' + score + ' pts</div>';
  document.body.appendChild(overlay);
  setTimeout(function() {
    overlay.style.transition = 'opacity 0.4s ease';
    overlay.style.opacity = '0';
    setTimeout(function() {
      overlay.remove();
      if (callback) callback();
    }, 400);
  }, 1800);
}

var MINIGAME_INFO = {
  'veggie-heroes': { src: 'veggie-heroes/index.html', title: 'Veggie Heroes', sub: 'Build the Best Plate to earn bonus points!', scoreDiv: 6 },
  'budget-hero': { src: 'budget-hero/index.html', title: 'Household Survival Budget', sub: 'Shop smart to feed your family and earn bonus points!', scoreDiv: 0 },
  'climate-response': { src: 'climate-response/index.html', title: 'Climate Shock Response', sub: 'Make the right choices to protect your farm!', scoreDiv: 0 }
};

function launchMiniGame(nextLevelIdx, gameType) {
  var info = MINIGAME_INFO[gameType] || MINIGAME_INFO['veggie-heroes'];
  var frame = document.getElementById('miniGameFrame');
  if (frame) frame.src = info.src;
  var titleEl = document.querySelector('.minigame-title');
  if (titleEl) titleEl.textContent = info.title;
  var subEl = document.querySelector('.minigame-sub');
  if (subEl) subEl.textContent = info.sub;
  updateMiniGameScore();
  showScreen('miniGameScreen');
  window._miniGameNextLevel = nextLevelIdx;
  window._miniGameType = gameType;
}

function handleMiniGameComplete(result) {
  var bonus = 0;
  var gameType = window._miniGameType || 'veggie-heroes';
  if (result && typeof result.bonusPoints === 'number') {
    bonus = result.bonusPoints;
  } else if (result && typeof result.score === 'number') {
    var info = MINIGAME_INFO[gameType];
    bonus = info && info.scoreDiv > 0 ? Math.round(result.score / info.scoreDiv) : Math.round(result.score / 5);
  }
  if (bonus > 0) {
    window._lastMiniGameBonus = bonus;
    score += bonus;
    updateScoreBadge();
    updateMiniGameScore();
    var badge = document.getElementById('miniGameScore');
    if (badge) {
      badge.classList.add('score-bumped');
      setTimeout(function() { badge.classList.remove('score-bumped'); }, 600);
    }
  }
}

function handleMiniGameReturn() {
  var frame = document.getElementById('miniGameFrame');
  if (frame) frame.src = '';
  var next = window._miniGameNextLevel;
  var bonus = window._lastMiniGameBonus || 0;
  window._lastMiniGameBonus = 0;
  var advanceFn = function() {
    if (typeof next === 'number' && next < LEVEL_CONFIGS.length) {
      currentLevel = next;
      selectedOption = null;
      answerSubmitted = false;
      hintUsed = false;
      renderLevelIntro();
      audioMgr.playLevelIntroLoop();
      showScreen('levelIntro');
    } else {
      showScore();
    }
  };
  if (bonus > 0) {
    showBonusOverlay(bonus, advanceFn);
  } else {
    advanceFn();
  }
}

window.addEventListener('message', function(e) {
  if (!e.data || typeof e.data !== 'object') return;
  if (e.data.type === 'veggieheroes:complete' || e.data.type === 'minigame:complete') {
    handleMiniGameComplete(e.data.result);
  }
  if (e.data.type === 'veggieheroes:return' || e.data.type === 'minigame:return') {
    handleMiniGameReturn();
  }
});

(function() {
  setTimeout(function() { audioMgr.playLevelIntroLoop(); showScreen("landing"); }, 3000);
})();

var _safeVideoTimers = [];
function _clearSafeVideoTimers() {
  _safeVideoTimers.forEach(function(t) { clearTimeout(t); });
  _safeVideoTimers = [];
}
function safePlayVideo(vid, onEnd, timeoutMs) {
  if (!vid) { if (onEnd) onEnd(); return; }
  vid.muted = true;
  vid.currentTime = 0;
  vid.load();
  var ended = false;
  function finish() { if (ended) return; ended = true; if (onEnd) onEnd(); }
  vid.onended = finish;
  vid.onerror = function() { var t = setTimeout(finish, 1000); _safeVideoTimers.push(t); };
  function doPlay() {
    var p = vid.play();
    if (p && p.then) p.catch(function() { var t = setTimeout(finish, 2000); _safeVideoTimers.push(t); });
  }
  if (vid.readyState >= 2) { doPlay(); }
  else { vid.addEventListener('canplay', function h() { vid.removeEventListener('canplay', h); doPlay(); }); }
  if (timeoutMs) { var t = setTimeout(finish, timeoutMs); _safeVideoTimers.push(t); }
}

function startGame() {
  score = 100;
  currentLevel = 0;
  selectedOption = null;
  answerSubmitted = false;
  hintUsed = false;
  updateScoreBadge();
  showScreen("introVideo");
  trackEvent('game_start', 'game', 'Game Started');
  var introVid = document.getElementById('introVideo_player');
  safePlayVideo(introVid, function() {
    showScreen('rulesVideo');
    resetRulesVideo();
  }, 45000);
}

function resetRulesVideo() {
  var vid = document.getElementById('rulesVideo_player');
  var btn = document.getElementById('unmuteRulesBtn');
  if (btn) btn.style.display = '';
  safePlayVideo(vid, function() {
    audioMgr.playSfx('level_select');
    renderLevelSelect();
    showScreen('levelSelect');
  }, 40000);
}

function skipIntroVideo() {
  stopAllMedia();
  showScreen('rulesVideo');
  resetRulesVideo();
}

function skipRulesVideo() {
  stopAllMedia();
  audioMgr.playSfx('level_select');
  renderLevelSelect();
  showScreen('levelSelect');
}

function startLevel(level) {
  var idx = level - 1;
  if (idx >= LEVEL_CONFIGS.length || level > unlockedLevels) return;
  currentLevel = idx;
  selectedOption = null;
  answerSubmitted = false;
  hintUsed = false;
  renderLevelIntro();
  audioMgr.playLevelIntroLoop();
  showScreen('levelIntro');
}

function startLevelFromIntro() {
  audioMgr.stopBackground();
  renderQuestion();
  showQuestion(false);
}

function skipLevelIntro() {
  stopAllMedia();
  renderQuestion();
  showQuestion(false);
}

function showQuestion(skipVideo) {
  selectedOption = null;
  answerSubmitted = false;
  updateScoreBadge();
  showScreen("question1");
  var feedback = document.getElementById("feedback");
  if (feedback) { feedback.textContent = ""; feedback.className = ""; }
  var submitEl = document.getElementById("submitBtn");
  if (submitEl) { submitEl.disabled = true; submitEl.style.display = 'none'; }
  var lifelineBtn = document.getElementById('btnLifeline');
  if (lifelineBtn) {
    if (hintUsed) { lifelineBtn.classList.add('used'); lifelineBtn.disabled = true; }
    else { lifelineBtn.classList.remove('used'); lifelineBtn.disabled = false; }
  }
  var face = document.getElementById('lifeline-face');
  if (face) face.textContent = hintUsed ? '\uD83D\uDCA1 Hint Used' : '\uD83D\uDCA1 Ask for Help';

  var config = getLevelConfig();
  var optCount = config.question.options.length;
  for (var i = 0; i < optCount; i++) {
    var opt = document.getElementById("opt-" + i);
    if (opt) {
      opt.classList.remove("selected", "sync-highlighted", "sync-correct", "sync-wrong", "seq-reveal");
      opt.classList.add("seq-hidden");
      opt.disabled = false;
    }
  }

  var contentEl = document.getElementById('questionContent');
  var waitingEl = document.getElementById('videoWaitingMsg');
  var questionTextEl = document.getElementById('questionTextBlock');
  var actionBtns = document.getElementById('actionBtns');
  var skipNarBtn = document.getElementById('skipNarrationBtn');

  if (skipVideo) {
    if (waitingEl) waitingEl.style.display = 'none';
    if (contentEl) contentEl.style.display = '';
    if (questionTextEl) questionTextEl.style.display = '';
    if (submitEl) submitEl.style.display = '';
    if (actionBtns) actionBtns.style.display = '';
    if (skipNarBtn) skipNarBtn.style.display = 'none';
    for (var i = 0; i < optCount; i++) {
      var opt = document.getElementById("opt-" + i);
      if (opt) { opt.classList.remove("seq-hidden"); }
    }
    return;
  }

  if (questionTextEl) questionTextEl.style.display = 'none';
  if (actionBtns) actionBtns.style.display = 'none';
  if (skipNarBtn) skipNarBtn.style.display = 'none';
  if (waitingEl) {
    waitingEl.style.display = '';
    var waitSpan = waitingEl.querySelector('.video-waiting-pill span');
    if (waitSpan) waitSpan.textContent = 'Watch the video... question coming up!';
  }
  if (contentEl) contentEl.style.display = '';

  var vid = document.getElementById('questionVideo');
  var btn = document.getElementById('unmuteQVideoBtn');
  if (btn) btn.style.display = '';
  var narrationStarted = false;
  var videoPlaying = false;

  if (vid && config.media.questionVideo) {
    vid.src = config.media.questionVideo;
    vid.load();
  }

  function startNarrationPhase() {
    if (narrationStarted) return;
    narrationStarted = true;
    videoPlaying = false;
    if (btn) btn.style.display = 'none';
    if (questionTextEl) questionTextEl.style.display = '';
    if (actionBtns) actionBtns.style.display = '';
    if (skipNarBtn) skipNarBtn.style.display = '';
    if (vid) { vid.pause(); vid.onended = null; }

    audioMgr.playBackground();
    audioMgr.duck();

    var optionCues = config.media.optionCues;
    var hasCues = optionCues && optionCues.length > 0;

    var narrationFiles = hasCues
      ? [config.media.questionAudio].filter(Boolean)
      : [
          config.media.questionAudio,
          config.media.optionA,
          config.media.optionB,
          config.media.optionC,
          config.media.optionD
        ].filter(Boolean);

    if (waitingEl) {
      waitingEl.style.display = '';
      var waitSpan = waitingEl.querySelector('.video-waiting-pill span');
      if (waitSpan) waitSpan.textContent = 'Listen to your host...';
    }

    var currentFileIndex = 0;
    var revealed = false;
    var revealedCount = 0;

    function revealAll() {
      if (revealed) return;
      revealed = true;
      audioMgr.unduck();
      if (waitingEl) waitingEl.style.display = 'none';
      if (submitEl) submitEl.style.display = '';
      if (skipNarBtn) skipNarBtn.style.display = 'none';
      for (var j = 0; j < optCount; j++) {
        var o = document.getElementById("opt-" + j);
        if (o) { o.classList.remove("seq-hidden"); o.classList.add("seq-reveal"); }
      }
    }

    if (hasCues && narrationFiles.length > 0 && narrationFiles[0]) {
      narrationAudio = new Audio(narrationFiles[0]);

      narrationAudio.ontimeupdate = function() {
        if (revealed || !optionCues) return;
        var t = narrationAudio.currentTime;
        var newCount = 0;
        for (var i = 0; i < optionCues.length; i++) {
          if (t >= optionCues[i]) newCount = i + 1;
        }
        if (newCount > revealedCount) {
          revealedCount = newCount;
          for (var j = 0; j < revealedCount && j < optCount; j++) {
            var o = document.getElementById("opt-" + j);
            if (o) { o.classList.remove("seq-hidden"); o.classList.add("seq-reveal"); }
          }
        }
      };

      narrationAudio.onended = function() { revealAll(); };
      narrationAudio.onerror = function() { revealAll(); };
      narrationAudio.play().catch(function() { revealAll(); });
    } else {
      function playNextFile() {
        if (revealed) return;
        if (currentFileIndex >= narrationFiles.length) { revealAll(); return; }
        narrationAudio = new Audio(narrationFiles[currentFileIndex]);
        narrationAudio.onended = function() {
          currentFileIndex++;
          if (currentFileIndex === 1) {}
          if (currentFileIndex >= 2) {
            for (var j = 0; j < currentFileIndex - 1 && j < optCount; j++) {
              var o = document.getElementById("opt-" + j);
              if (o) { o.classList.remove("seq-hidden"); o.classList.add("seq-reveal"); }
            }
          }
          playNextFile();
        };
        narrationAudio.onerror = function() {
          currentFileIndex++;
          if (currentFileIndex >= 2) {
            for (var j = 0; j < currentFileIndex - 1 && j < optCount; j++) {
              var o = document.getElementById("opt-" + j);
              if (o) { o.classList.remove("seq-hidden"); o.classList.add("seq-reveal"); }
            }
          }
          playNextFile();
        };
        narrationAudio.play().catch(function() {
          currentFileIndex++;
          if (currentFileIndex >= 2) {
            for (var j = 0; j < currentFileIndex - 1 && j < optCount; j++) {
              var o = document.getElementById("opt-" + j);
              if (o) { o.classList.remove("seq-hidden"); o.classList.add("seq-reveal"); }
            }
          }
          playNextFile();
        });
      }

      if (narrationFiles.length === 0) { revealAll(); }
      else { playNextFile(); }
    }

    setTimeout(function() { if (!revealed) revealAll(); }, 60000);
  }

  function tryPlayVideo() {
    if (narrationStarted) return;
    vid.currentTime = 0;
    vid.muted = false;
    vid.onended = function() { startNarrationPhase(); };
    videoPlaying = true;
    var vp = vid.play();
    if (vp && vp.then) {
      vp.then(function() { if (btn) btn.style.display = 'none'; }).catch(function() {
        vid.muted = true;
        var mp = vid.play();
        if (mp && mp.then) {
          mp.then(function() { if (btn) btn.style.display = 'none'; }).catch(function() {
            videoPlaying = false;
            startNarrationPhase();
          });
        }
      });
    }
  }

  if (vid && config.media.questionVideo) {
    if (vid.readyState >= 2) { tryPlayVideo(); }
    else {
      vid.addEventListener('canplay', function onCanPlay() {
        vid.removeEventListener('canplay', onCanPlay);
        if (!narrationStarted) tryPlayVideo();
      });
    }
    setTimeout(function() {
      if (!narrationStarted && !videoPlaying) startNarrationPhase();
    }, 8000);
  } else {
    startNarrationPhase();
  }
}

function skipNarration() {
  stopAllMedia();
  var config = getLevelConfig();
  var optCount = config.question.options.length;
  var waitingEl = document.getElementById('videoWaitingMsg');
  var submitEl = document.getElementById('submitBtn');
  var skipNarBtn = document.getElementById('skipNarrationBtn');
  if (waitingEl) waitingEl.style.display = 'none';
  if (submitEl) submitEl.style.display = '';
  if (skipNarBtn) skipNarBtn.style.display = 'none';
  for (var j = 0; j < optCount; j++) {
    var o = document.getElementById("opt-" + j);
    if (o) { o.classList.remove("seq-hidden"); o.classList.add("seq-reveal"); }
  }
}

function selectAnswer(index) {
  if (answerSubmitted) return;
  selectedOption = index;
  var config = getLevelConfig();
  for (var i = 0; i < config.question.options.length; i++) {
    var opt = document.getElementById("opt-" + i);
    if (opt) {
      if (i === index) opt.classList.add("selected");
      else opt.classList.remove("selected");
    }
  }
  var submitEl = document.getElementById("submitBtn");
  if (submitEl) submitEl.disabled = false;
}

function submitAnswer() {
  if (selectedOption === null || answerSubmitted) return;
  answerSubmitted = true;
  audioMgr.stopBackground();
  var config = getLevelConfig();
  var feedback = document.getElementById("feedback");
  var optCount = config.question.options.length;
  for (var i = 0; i < optCount; i++) {
    var opt = document.getElementById("opt-" + i);
    if (opt) opt.disabled = true;
  }
  var submitEl = document.getElementById("submitBtn");
  if (submitEl) submitEl.disabled = true;

  if (selectedOption === config.question.correctIndex) {
    score += 10;
    updateScoreBadge();
    if (feedback) { feedback.textContent = config.correctFeedback; feedback.className = "correct"; }
    audioMgr.playSfx("correct");
    setTimeout(function() {
      showScreen("correctVideoScreen");
      playFeedbackVideo("correctVideo_player", config.media.correctVideo, function() {
        audioMgr.playSfx("correct");
        if (currentLevel < LEVEL_CONFIGS.length - 1) {
          renderInsight();
          showScreen('insightScreen');
        } else {
          showScore();
        }
      });
    }, 1200);
  } else {
    score -= 15;
    updateScoreBadge();
    if (feedback) { feedback.textContent = config.wrongFeedback; feedback.className = "wrong"; }
    audioMgr.playSfx("incorrect");
    setTimeout(function() {
      showScreen("wrongVideoScreen");
      playFeedbackVideo("wrongVideo_player", config.media.wrongVideo, function() { showQuestion(true); });
    }, 1200);
  }
}

function playFeedbackVideo(videoId, mediaSrc, onEndCallback) {
  var vid = document.getElementById(videoId);
  if (!vid || !mediaSrc) { setTimeout(onEndCallback, 2000); return; }
  var fired = false;
  function done() { if (fired) return; fired = true; vid.onended = null; onEndCallback(); }
  vid.onended = done;
  vid.onerror = function() { setTimeout(done, 1000); };
  vid.src = mediaSrc;
  vid.currentTime = 0;
  vid.muted = false;
  vid.load();
  function doPlay() {
    var p = vid.play();
    if (p && p.then) {
      p.catch(function() {
        vid.muted = true;
        var mp = vid.play();
        if (mp && mp.then) mp.catch(function() { setTimeout(done, 2000); });
      });
    }
  }
  vid.addEventListener('canplay', function h() { vid.removeEventListener('canplay', h); doPlay(); });
  setTimeout(done, 60000);
}

function showHint() {
  if (hintUsed) return;
  hintUsed = true;
  document.getElementById('hintPopup').classList.add('active');
  var btn = document.getElementById('btnLifeline');
  if (btn) { btn.classList.add('used'); btn.disabled = true; }
  var face = document.getElementById('lifeline-face');
  if (face) face.textContent = '\uD83D\uDCA1 Hint Used';
}
function closeHint() { document.getElementById('hintPopup').classList.remove('active'); }
function showInfoPanel() { document.getElementById('infoPopup').classList.add('active'); }
function closeInfo() { document.getElementById('infoPopup').classList.remove('active'); }

function unmuteIntroVideo() {
  var vid = document.getElementById('introVideo_player');
  var btn = document.getElementById('unmuteIntroBtn');
  if (vid && btn) { vid.muted = false; vid.currentTime = 0; vid.play(); btn.style.display = 'none'; }
}
function unmuteRulesVideo() {
  var vid = document.getElementById('rulesVideo_player');
  var btn = document.getElementById('unmuteRulesBtn');
  if (vid && btn) { vid.muted = false; vid.currentTime = 0; vid.play(); btn.style.display = 'none'; }
}
function resetAboutVideo() {
  var vid = document.getElementById('aboutVideo');
  var btn = document.getElementById('unmuteBtn');
  if (vid) { vid.muted = true; vid.currentTime = 0; vid.play(); }
  if (btn) btn.style.display = '';
}
function unmuteAboutVideo() {
  var vid = document.getElementById('aboutVideo');
  var btn = document.getElementById('unmuteBtn');
  if (vid && btn) { vid.muted = false; vid.currentTime = 0; vid.play(); btn.style.display = 'none'; }
}
function unmuteQuestionVideo() {
  var vid = document.getElementById('questionVideo');
  var btn = document.getElementById('unmuteQVideoBtn');
  if (btn) btn.style.display = 'none';
  if (vid) { vid.muted = false; vid.currentTime = 0; vid.play().catch(function(){}); }
}

function getDrawEntries(percent) {
  if (percent >= 91) return 6;
  if (percent >= 81) return 5;
  if (percent >= 71) return 4;
  if (percent >= 61) return 3;
  if (percent >= 51) return 2;
  return 1;
}

function showScore() {
  showScreen("scoreScreen");
  document.getElementById("scoreText").textContent = score + " points";
  var percent = Math.round((score / maxScore) * 100);
  document.getElementById("percentText").textContent = percent + "%";
  var entries = getDrawEntries(percent);
  document.getElementById("drawEntriesText").textContent = entries + (entries === 1 ? " Entry" : " Entries");

  var baseUrl = window.location.href.replace(/[#?].*$/, '');
  var msg = "I scored " + score + " points on Zero Hunger Quest! Play here: " + baseUrl;
  var grid = document.getElementById("shareGrid");
  if (grid) {
    var wa = grid.querySelector('[data-testid="link-share-whatsapp"]');
    var fb = grid.querySelector('[data-testid="link-share-facebook"]');
    var xBtn = grid.querySelector('[data-testid="link-share-x"]');
    var em = grid.querySelector('[data-testid="link-share-email"]');
    if (wa) wa.href = "https://wa.me/?text=" + encodeURIComponent(msg);
    if (fb) fb.href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(baseUrl);
    if (xBtn) xBtn.href = "https://x.com/intent/tweet?text=" + encodeURIComponent(msg);
    if (em) em.href = "mailto:?subject=" + encodeURIComponent("Zero Hunger Quest") + "&body=" + encodeURIComponent("I scored " + score + " points! Play here: " + baseUrl);
  }
}

function submitEntry() {
  alert("Entry submitted! You\u2019re in this month's draw. Good luck!");
}

var currentRating = 0;
var ratingLabels = ['', 'Could be better', 'It was okay', 'Pretty good!', 'Really great!', 'Absolutely loved it!'];

function openRating() {
  currentRating = 0;
  document.getElementById('ratingForm').style.display = '';
  document.getElementById('ratingThanks').style.display = 'none';
  document.getElementById('ratingLabel').textContent = '';
  document.getElementById('submitRatingBtn').style.opacity = '0.5';
  document.getElementById('submitRatingBtn').style.pointerEvents = 'none';
  updateStars(0);
  document.getElementById('ratingModal').style.display = '';
}
function closeRating() { document.getElementById('ratingModal').style.display = 'none'; }
function updateStars(count) {
  var btns = document.querySelectorAll('#ratingStars .star-icon');
  for (var i = 0; i < btns.length; i++) { if (i < count) btns[i].classList.add('active'); else btns[i].classList.remove('active'); }
}
function hoverStar(n) { updateStars(n || currentRating); }
function selectStar(n) {
  currentRating = n;
  updateStars(n);
  document.getElementById('ratingLabel').textContent = ratingLabels[n] || '';
  document.getElementById('submitRatingBtn').style.opacity = '1';
  document.getElementById('submitRatingBtn').style.pointerEvents = 'auto';
}
function submitRating() {
  if (currentRating === 0) return;
  document.getElementById('ratingForm').style.display = 'none';
  var html = '';
  for (var i = 1; i <= 5; i++) {
    var cls = i <= currentRating ? 'fill:#ffd43b;stroke:#ffd43b;' : 'fill:transparent;stroke:rgba(255,255,255,0.3);';
    html += '<svg viewBox="0 0 24 24" style="width:2rem;height:2rem;stroke-width:1.5;' + cls + '"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  }
  document.getElementById('ratingStarsResult').innerHTML = html;
  document.getElementById('ratingNotedText').textContent = 'Your ' + currentRating + '-star rating has been noted.';
  document.getElementById('ratingThanks').style.display = '';
}

function resetGame() {
  score = 100;
  currentLevel = 0;
  selectedOption = null;
  answerSubmitted = false;
  hintUsed = false;
  updateScoreBadge();
  showScreen("landing");
}
