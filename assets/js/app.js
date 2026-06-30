/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const STORAGE_KEY = "madrasati-arabic-poetry-v2";

// Initial state structure
let state = {
  currentScreen: "home", // "home", "topics", "practice", "results"
  activeTopicId: null,
  theme: "light",
  topicStates: {} // isolated states per topic
};

// Help generate academic evaluation descriptors
function getAcademicLabel(score) {
  if (score === undefined || score === null) return "غير مقيّم";
  const num = parseInt(score);
  if (isNaN(num)) return "غير مقيّم";
  if (num === 0) return "بحاجة لتركيز أكبر وتأسيس كامل ❌";
  if (num <= 2) return "تحتاج جهد إضافي ومراجعة دقيقة ⚠️";
  if (num <= 4) return "مقبول — تحتاج سد بعض الثغرات 👍";
  if (num <= 6) return "جيد — أداء مرضي ومتماسك ✨";
  if (num <= 8) return "جيد جداً — اقتربت من الإتقان الكامل 🌟";
  if (num <= 9) return "ممتاز — فهم عميق ومتميز 🏆";
  return "أداء عبقري ودرجة كاملة! 👑";
}

// Get or create isolated state for the active topic
function getActiveTopicState() {
  const tid = state.activeTopicId;
  if (!tid) return null;
  if (!state.topicStates[tid]) {
    state.topicStates[tid] = getDefaultTopicState(tid);
  }
  return state.topicStates[tid];
}

function getDefaultTopicState(topicId) {
  const topic = window.TOPICS.find(t => t.id === topicId);
  const questions = topic ? topic.questions : [];
  const expanded = {};
  if (questions.length > 0) {
    expanded[questions[0].id] = true;
  }
  return {
    currentIndex: 0,
    answers: {},
    shownAnswers: {},
    ratings: {},
    mastery: {},
    expandedCards: expanded,
    filter: "all"
  };
}

// Load state from localStorage
function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed };
    } catch (e) {
      console.error("Error loading state:", e);
    }
  }
}

// Save state to localStorage
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Initialize application
document.addEventListener("DOMContentLoaded", () => {
  loadState();
  applyTheme();
  renderApp();
  setupGlobalEvents();
});

function setupGlobalEvents() {
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", toggleTheme);
  }

  const brand = document.getElementById("nav-brand");
  if (brand) {
    brand.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo("home");
    });
  }

  // Reset modal setup
  const btnCancelReset = document.getElementById("modal-cancel");
  const btnConfirmReset = document.getElementById("modal-confirm");
  const resetModal = document.getElementById("reset-modal");

  if (btnCancelReset && resetModal) {
    btnCancelReset.addEventListener("click", () => {
      resetModal.style.display = "none";
    });
  }

  if (btnConfirmReset && resetModal) {
    btnConfirmReset.addEventListener("click", () => {
      resetModal.style.display = "none";
      performReset();
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === resetModal) {
      resetModal.style.display = "none";
    }
  });
}

function applyTheme() {
  const html = document.documentElement;
  html.setAttribute("data-theme", state.theme);
  
  const themeIcon = document.getElementById("theme-icon");
  if (themeIcon) {
    if (state.theme === "dark") {
      themeIcon.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
      `;
    } else {
      themeIcon.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
      `;
    }
  }
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  applyTheme();
  saveState();
}

function navigateTo(screen) {
  state.currentScreen = screen;
  saveState();
  renderApp();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function promptReset() {
  const resetModal = document.getElementById("reset-modal");
  if (resetModal) {
    const topic = window.TOPICS.find(t => t.id === state.activeTopicId);
    const textElement = resetModal.querySelector(".modal-text");
    if (textElement && topic) {
      textElement.textContent = `هل أنت متأكد من رغبتك في حذف جميع إجاباتك السابقة والتقييمات الذاتية ومستويات تمكنك الخاصة بموضوع "${topic.title}" فقط والبدء من الصفر؟ لن يتم تعديل الموضوعات الأخرى.`;
    }
    resetModal.style.display = "flex";
  } else {
    if (confirm("هل أنت متأكد من البدء من الصفر؟")) {
      performReset();
    }
  }
}

function performReset() {
  const tid = state.activeTopicId;
  if (tid) {
    state.topicStates[tid] = getDefaultTopicState(tid);
    saveState();
    navigateTo("practice");
  }
}

function renderApp() {
  const mainContent = document.getElementById("main-content");
  if (!mainContent) return;

  const navHomeBtn = document.getElementById("nav-home-btn");
  if (navHomeBtn) {
    if (state.currentScreen === "home") {
      navHomeBtn.style.display = "none";
    } else {
      navHomeBtn.style.display = "inline-flex";
    }
  }

  mainContent.innerHTML = "";

  if (state.currentScreen === "home") {
    renderHomeScreen(mainContent);
  } else if (state.currentScreen === "topics") {
    renderTopicsScreen(mainContent);
  } else if (state.currentScreen === "practice") {
    renderPracticeScreen(mainContent);
  } else if (state.currentScreen === "results") {
    renderResultsScreen(mainContent);
  }
}

// 1. Home Screen Layout
function renderHomeScreen(container) {
  let totalQuestionsCount = 0;
  let totalSolvedCount = 0;

  window.TOPICS.forEach(topic => {
    totalQuestionsCount += topic.questions.length;
    const tState = state.topicStates[topic.id];
    if (tState && tState.answers) {
      totalSolvedCount += Object.keys(tState.answers).filter(qId => (tState.answers[qId] || "").trim().length > 0).length;
    }
  });

  const hasHistory = totalSolvedCount > 0;

  const homeHTML = `
    <div class="home-screen" id="home-screen">
      <h1 class="home-title">تطبيق مدرسي</h1>
      <p class="home-subtitle">منصة التقييم الذاتي التفاعلية للأدب والنصوص للصف السادس الإعدادي بوزارة التربية العراقية</p>
      
      <div class="home-steps-card">
        <h3 class="home-steps-title">طريقة العمل في التطبيق:</h3>
        <ul class="home-steps-list">
          <li>
            <span class="home-steps-num">١</span>
            <span>اختر موضوعاً من الموضوعات الوزارية المتاحة للدراسة والتقييم.</span>
          </li>
          <li>
            <span class="home-steps-num">٢</span>
            <span>اكتب جوابك الكامل بصراحة وأمانة تامة في حقل الإجابة.</span>
          </li>
          <li>
            <span class="home-steps-num">٣</span>
            <span>انقر على زر (عرض الجواب النموذجي) لمقارنة جوابك بالمصدر الرسمي.</span>
          </li>
          <li>
            <span class="home-steps-num">٤</span>
            <span>قيّم تمكنك وسجل درجتك على تدريج ميزان التقييم الذاتي من (0 إلى 10).</span>
          </li>
        </ul>
      </div>

      <div class="home-stats-preview">
        عدد الموضوعات المتاحة: ${window.TOPICS.length} موضوعات تفصيلية تشمل ${totalQuestionsCount} سؤالاً وزارياً.
        ${hasHistory ? `<br><span style="color:var(--color-primary); font-weight:700;">لقد أجبت على ${totalSolvedCount} سؤالاً وزارياً حتى الآن.</span>` : ""}
      </div>

      <div class="home-actions">
        <button class="btn btn-primary" id="btn-start-topics">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-graduation-cap"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M6 18.8 6 12"/><path d="M18 12v6.8a2 2 0 0 1-1.332 1.888L12 22"/></svg>
          الانتقال إلى الموضوعات الدراسية
        </button>
      </div>
    </div>
  `;

  container.innerHTML = homeHTML;

  const btnStartTopics = document.getElementById("btn-start-topics");
  if (btnStartTopics) {
    btnStartTopics.addEventListener("click", () => navigateTo("topics"));
  }
}

// 2. Topics Selection Screen Layout
function renderTopicsScreen(container) {
  const topicsHTML = `
    <h2 class="topics-title">تطبيق مدرسي</h2>
    <p class="topics-subtitle">يرجى اختيار أحد الموضوعات الأدبية الوزارية لبدء جلسة التقييم الذاتي وحفظ تقدمك:</p>

    <div class="topics-grid" id="topics-grid"></div>

    <div style="text-align: center; margin-top: 2rem;">
      <button class="btn btn-secondary" onclick="navigateTo('home')">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-home"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        العودة للرئيسية
      </button>
    </div>
  `;

  container.innerHTML = topicsHTML;

  const grid = document.getElementById("topics-grid");
  if (!grid) return;

  window.TOPICS.forEach((topic, idx) => {
    const tState = state.topicStates[topic.id] || getDefaultTopicState(topic.id);
    const solvedCount = Object.keys(tState.answers).filter(qId => (tState.answers[qId] || "").trim().length > 0).length;
    const totalCount = topic.questions.length;
    const progressPercent = Math.round((solvedCount / totalCount) * 100);

    const card = document.createElement("div");
    card.className = "topic-card";
    card.addEventListener("click", () => {
      state.activeTopicId = topic.id;
      saveState();
      navigateTo("practice");
    });

    card.innerHTML = `
      <div class="topic-card-header">
        <span class="topic-num-badge">${idx + 1}</span>
        <span style="font-size: 0.85rem; font-weight: 700; color: var(--color-primary);">${totalCount} أسئلة</span>
      </div>
      <h3 class="topic-card-title">${topic.title}</h3>
      <p class="topic-card-subtitle">${topic.subtitle || ""}</p>
      
      <div style="margin-top: 1rem;">
        <div style="display: flex; justify-content: space-between; font-size: 0.75rem; margin-bottom: 0.25rem; font-weight: 700;">
          <span style="color: var(--color-text-muted);">نسبة الإجابة:</span>
          <span style="color: var(--color-primary);">${progressPercent}%</span>
        </div>
        <div style="background: var(--color-border); height: 6px; border-radius: 3px; overflow: hidden;">
          <div style="width: ${progressPercent}%; background: var(--color-primary); height: 100%;"></div>
        </div>
      </div>

      <div class="topic-card-stats">
        <span>محلول: ${solvedCount} / ${totalCount}</span>
        <span>${progressPercent === 100 ? "مكتمل الأداء ✅" : "قيد الدراسة ✍️"}</span>
      </div>
    `;

    grid.appendChild(card);
  });
}

// 3. Practice Screen Helper Functions
function getFilteredQuestions(tState, questions) {
  const currentFilter = tState.filter || "all";
  return questions.filter(q => {
    const isAnswered = !!tState.answers[q.id] && tState.answers[q.id].trim().length > 0;
    const hasRating = tState.ratings[q.id] !== undefined;
    const masteryStatus = tState.mastery[q.id];

    if (currentFilter === "unanswered") {
      return !isAnswered;
    }
    if (currentFilter === "unrated") {
      return !hasRating;
    }
    if (currentFilter === "needs_review") {
      return masteryStatus === "mid";
    }
    if (currentFilter === "not_mastered") {
      return masteryStatus === "low";
    }
    if (currentFilter === "mastered") {
      return masteryStatus === "high";
    }
    return true; // "all"
  });
}

function getFilteredIndex(tState, questions, filtered) {
  const currentQ = questions[tState.currentIndex];
  if (!currentQ) return -1;
  return filtered.findIndex(q => q.id === currentQ.id);
}

function ensureValidFilterSelection(tState, questions) {
  const filtered = getFilteredQuestions(tState, questions);
  if (filtered.length === 0) return;
  const idx = getFilteredIndex(tState, questions, filtered);
  if (idx === -1) {
    const targetQ = filtered[0];
    const origIndex = questions.findIndex(q => q.id === targetQ.id);
    if (origIndex !== -1) {
      tState.currentIndex = origIndex;
      tState.expandedCards = {};
      tState.expandedCards[targetQ.id] = true;
      saveState();
    }
  }
}

window.setFilter = function(newFilter) {
  const tState = getActiveTopicState();
  const topic = window.TOPICS.find(t => t.id === state.activeTopicId);
  if (!tState || !topic) return;

  tState.filter = newFilter;
  ensureValidFilterSelection(tState, topic.questions);
  saveState();
  renderApp();
};

// 4. Practice Screen Layout
function renderPracticeScreen(container) {
  const topic = window.TOPICS.find(t => t.id === state.activeTopicId);
  const tState = getActiveTopicState();
  if (!topic || !tState) {
    navigateTo("topics");
    return;
  }

  const questions = topic.questions;
  const totalQuestions = questions.length;

  ensureValidFilterSelection(tState, questions);

  const filtered = getFilteredQuestions(tState, questions);
  const filteredIdx = getFilteredIndex(tState, questions, filtered);

  const answeredCount = questions.filter(q => (tState.answers[q.id] || "").trim().length > 0).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const ratedCount = questions.filter(q => tState.ratings[q.id] !== undefined).length;
  const ratedPercent = Math.round((ratedCount / totalQuestions) * 100);

  const practiceHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--color-border); padding-bottom: 0.5rem;">
      <button class="btn btn-secondary" onclick="navigateTo('topics')">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
        قائمة الموضوعات
      </button>
      <h3 style="font-size: 1.15rem; font-weight: 800; color: var(--color-primary);">${topic.title}</h3>
    </div>

    <div class="practice-header">
      <div class="progress-container" style="margin-bottom: 0.4rem;">
        <span class="progress-label" style="font-size: 0.85rem; color: var(--color-text-muted); display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--madrasati-medium-purple); display: inline-block;"></span>
          أسئلة أجبت عليها في هذا الموضوع: ${answeredCount} من ${totalQuestions}
        </span>
        <span class="progress-label" style="font-size: 0.85rem; color: var(--madrasati-medium-purple); font-weight: 600;">${progressPercent}%</span>
      </div>
      <div class="progress-bar-outer" style="height: 6px; margin-bottom: 0.75rem;">
        <div class="progress-bar-inner" style="width: ${progressPercent}%; background-color: var(--madrasati-medium-purple);"></div>
      </div>

      <div class="progress-container" style="margin-bottom: 0.4rem;">
        <span class="progress-label" style="font-size: 0.9rem; color: var(--color-text-main); font-weight: 700; display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--color-primary); display: inline-block;"></span>
          نسبة الأسئلة المقيمة في هذا الموضوع: ${ratedCount} من ${totalQuestions}
        </span>
        <span class="progress-label" style="font-size: 0.9rem; color: var(--color-primary); font-weight: 700;">${ratedPercent}%</span>
      </div>
      <div class="progress-bar-outer" style="height: 8px; margin-bottom: 1.5rem;">
        <div class="progress-bar-inner" style="width: ${ratedPercent}%; background-color: var(--color-primary);"></div>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <span class="filter-label">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-filter"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          تصفية الأسئلة:
        </span>
        <div class="filter-options">
          <button class="filter-btn ${tState.filter === 'all' ? 'active' : ''}" onclick="setFilter('all')">الكل</button>
          <button class="filter-btn ${tState.filter === 'unanswered' ? 'active' : ''}" onclick="setFilter('unanswered')">غير المحلولة</button>
          <button class="filter-btn ${tState.filter === 'unrated' ? 'active' : ''}" onclick="setFilter('unrated')">لم يتم التقييم</button>
          <button class="filter-btn ${tState.filter === 'needs_review' ? 'active' : ''}" onclick="setFilter('needs_review')">تحتاج مراجعة</button>
          <button class="filter-btn ${tState.filter === 'not_mastered' ? 'active' : ''}" onclick="setFilter('not_mastered')">غير متمكن</button>
          <button class="filter-btn ${tState.filter === 'mastered' ? 'active' : ''}" onclick="setFilter('mastered')">متمكن</button>
        </div>
      </div>
      
      <!-- Horizontal navigation rail of filtered questions -->
      <div class="question-navigator" id="nav-rail"></div>
    </div>

    <div class="questions-list" id="accordion-container"></div>

    <!-- Bottom Pagination Quick Navigation -->
    <div class="bottom-pagination-container">
      <div class="pagination-header">
        <span class="pagination-title">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-layout-grid"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
          الوصول السريع للأسئلة:
        </span>
        <div class="pagination-legend">
          <span class="legend-item"><span class="legend-dot unanswered"></span>غير مُجاب</span>
          <span class="legend-item"><span class="legend-dot answered"></span>مُجاب</span>
          <span class="legend-item"><span class="legend-dot active"></span>السؤال الحالي</span>
        </div>
      </div>
      <div class="pagination-list" id="bottom-pagination-list"></div>
    </div>

    <div class="bottom-nav">
      <button class="btn btn-secondary" id="btn-prev-q">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
        السؤال السابق
      </button>

      <button class="btn btn-primary" id="btn-finish-practice">
        إنهاء التدريب وعرض النتيجة
      </button>

      <button class="btn btn-secondary" id="btn-next-q">
        السؤال التالي
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-left"><path d="m12 19 7-7-7-7"/><path d="M5 12h14"/></svg>
      </button>
    </div>
  `;

  container.innerHTML = practiceHTML;

  renderNavigationRail(filtered, tState, questions);
  renderBottomPagination(filtered, tState, questions);
  renderAccordionCards(filtered, tState, questions);

  const btnPrev = document.getElementById("btn-prev-q");
  const btnNext = document.getElementById("btn-next-q");
  const btnFinish = document.getElementById("btn-finish-practice");

  if (btnPrev) {
    btnPrev.disabled = filtered.length === 0 || filteredIdx <= 0;
    btnPrev.addEventListener("click", () => {
      if (filteredIdx > 0) {
        const targetQ = filtered[filteredIdx - 1];
        const origIndex = questions.findIndex(q => q.id === targetQ.id);
        if (origIndex !== -1) {
          setFocusedIndex(origIndex);
        }
      }
    });
  }

  if (btnNext) {
    btnNext.disabled = filtered.length === 0 || filteredIdx === -1 || filteredIdx >= filtered.length - 1;
    btnNext.addEventListener("click", () => {
      if (filteredIdx < filtered.length - 1) {
        const targetQ = filtered[filteredIdx + 1];
        const origIndex = questions.findIndex(q => q.id === targetQ.id);
        if (origIndex !== -1) {
          setFocusedIndex(origIndex);
        }
      }
    });
  }

  if (btnFinish) {
    btnFinish.addEventListener("click", () => {
      navigateTo("results");
    });
  }
}

function renderNavigationRail(filtered, tState, questions) {
  const rail = document.getElementById("nav-rail");
  if (!rail) return;

  filtered.forEach((q) => {
    const originalIdx = questions.findIndex(item => item.id === q.id);
    const originalNum = originalIdx + 1;
    const isDotActive = tState.currentIndex === originalIdx;

    const dot = document.createElement("div");
    dot.className = `nav-dot ${isDotActive ? 'active' : ''} ${tState.answers[q.id] ? 'answered' : ''}`;
    dot.dataset.qId = q.id;
    dot.textContent = originalNum;
    dot.title = `سؤال ${originalNum}`;
    
    dot.addEventListener("click", () => {
      setFocusedIndex(originalIdx);
    });

    rail.appendChild(dot);
  });

  const activeDot = rail.querySelector(".nav-dot.active");
  if (activeDot) {
    activeDot.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
}

function renderBottomPagination(filtered, tState, questions) {
  const list = document.getElementById("bottom-pagination-list");
  if (!list) return;

  filtered.forEach((q) => {
    const originalIdx = questions.findIndex(item => item.id === q.id);
    const originalNum = originalIdx + 1;
    const isCurrent = tState.currentIndex === originalIdx;
    const isAnswered = !!tState.answers[q.id] && tState.answers[q.id].trim().length > 0;

    const btn = document.createElement("button");
    btn.className = `pagination-item-btn ${isCurrent ? 'active' : ''} ${isAnswered ? 'answered' : 'unanswered'}`;
    btn.dataset.qId = q.id;
    
    let indicatorHTML = "";
    if (isAnswered) {
      indicatorHTML = `
        <span class="status-indicator-badge answered-badge">
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check"><path d="M20 6 9 17l-5-5"/></svg>
        </span>
      `;
    } else {
      indicatorHTML = `<span class="status-indicator-badge unanswered-badge"></span>`;
    }

    btn.innerHTML = `
      <span class="btn-num">${originalNum}</span>
      ${indicatorHTML}
    `;
    btn.title = `سؤال ${originalNum}: ${isAnswered ? 'مُجاب' : 'غير مُجاب'}`;

    btn.addEventListener("click", () => {
      setFocusedIndex(originalIdx);
    });

    list.appendChild(btn);
  });

  const activeBtn = list.querySelector(".pagination-item-btn.active");
  if (activeBtn) {
    activeBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
}

function setFocusedIndex(idx) {
  const tState = getActiveTopicState();
  const topic = window.TOPICS.find(t => t.id === state.activeTopicId);
  if (!tState || !topic) return;

  tState.currentIndex = idx;
  tState.expandedCards = {};
  const targetQ = topic.questions[idx];
  tState.expandedCards[targetQ.id] = true;

  saveState();
  renderApp();

  setTimeout(() => {
    const activeCard = document.getElementById(`card-${targetQ.id}`);
    if (activeCard) {
      activeCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, 50);
}

// 5. Accordion Card / Question Body rendering
function renderAccordionCards(filtered, tState, questions) {
  const container = document.getElementById("accordion-container");
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-filter-state">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-filter-x"><path d="M13.013 3H21v2l-7.381 7.381a1 1 0 0 0-.262.535l-.757 3.533-3.411-3.411M3 3l18 18M9 3h1.243a1 1 0 0 1 .707.293L13.01 5.36M9 9.172 4.381 4.552A1 1 0 0 0 3 5v2l6 6v6l3 3v-7"/></svg>
        <h3>لا توجد أسئلة تطابق التصفية الحالية</h3>
        <p>جرب اختيار تصنيف تصفية آخر أو عرض جميع الأسئلة للحل والتقييم.</p>
        <button class="btn btn-primary" onclick="setFilter('all')">عرض جميع الأسئلة</button>
      </div>
    `;
    return;
  }

  const filteredIdx = getFilteredIndex(tState, questions, filtered);
  if (filteredIdx === -1) return;

  const q = filtered[filteredIdx];
  const originalIdx = questions.findIndex(item => item.id === q.id);
  const originalNum = originalIdx + 1;

  const isAnswered = !!tState.answers[q.id] && tState.answers[q.id].trim().length > 0;
  const isShown = !!tState.shownAnswers[q.id];
  const hasRating = tState.ratings[q.id] !== undefined;
  const masteryStatus = tState.mastery[q.id];

  let statusText = "لم تتم الإجابة";
  let statusClass = "status-unanswered";

  if (hasRating) {
    statusText = "تم التقييم";
    statusClass = "status-rated";
  } else if (isShown) {
    statusText = "تم عرض الجواب";
    statusClass = "status-viewed";
  } else if (isAnswered) {
    statusText = "تمت الإجابة";
    statusClass = "status-answered";
  }

  let masteryBadgeHTML = "";
  if (masteryStatus) {
    let mText = "";
    let mClass = "";
    if (masteryStatus === "high") {
      mText = "متمكن";
      mClass = "mastery-high";
    } else if (masteryStatus === "mid") {
      mText = "يحتاج مراجعة";
      mClass = "mastery-mid";
    } else if (masteryStatus === "low") {
      mText = "غير متمكن";
      mClass = "mastery-low";
    }
    masteryBadgeHTML = `<span class="mastery-badge ${mClass}">${mText}</span>`;
  }

  const card = document.createElement("div");
  card.id = `card-${q.id}`;
  card.className = `accordion-card active`;

  const questionSnippet = q.question.substring(0, 45).replace(/\n/g, " ") + (q.question.length > 45 ? "..." : "");

  // Render Prompt Poetry (if present)
  let promptPoetryHTML = "";
  if (q.promptPoetry && q.promptPoetry.length > 0) {
    promptPoetryHTML = `
      <div class="poetry-wrapper" style="margin-bottom: 1.25rem;">
        <div class="poetry-verse" dir="rtl" lang="ar">
          ${q.promptPoetry.map(verse => {
            if (verse.layout === "two-halves") {
              return `
                <div class="poetry-two-halves">
                  <span class="poetry-hemistich">${verse.sadr}</span>
                  <span class="poetry-hemistich">${verse.ajuz}</span>
                </div>
              `;
            } else {
              return `<div class="poetry-line">${verse.text || ""}</div>`;
            }
          }).join("")}
        </div>
      </div>
    `;
  }

  // Answer Poetry Section (Loaded under model-answer-section to satisfy hidden rule)
  let answerPoetryHTML = "";
  if (q.answerPoetry && q.answerPoetry.length > 0) {
    answerPoetryHTML = `
      <div class="poetry-wrapper" style="margin-top: 1.25rem; border-top: 1px dashed var(--color-border); padding-top: 0.75rem;">
        <div style="font-size: 0.85rem; font-weight: 700; color: var(--color-primary); margin-bottom: 0.5rem; text-align: right;">الأبيات الشعرية المطلوبة كشاهد/حل:</div>
        <div class="poetry-verse" dir="rtl" lang="ar" style="background: var(--color-bg);">
          ${q.answerPoetry.map(verse => {
            if (verse.layout === "two-halves") {
              return `
                <div class="poetry-two-halves" style="margin-bottom: 0.5rem;">
                  <span class="poetry-hemistich" style="font-weight: 700; color: var(--color-text-main);">${verse.sadr}</span>
                  <span class="poetry-hemistich" style="font-weight: 700; color: var(--color-text-main);">${verse.ajuz}</span>
                </div>
              `;
            } else {
              return `<div class="poetry-line" style="font-weight: 700;">${verse.text || ""}</div>`;
            }
          }).join("")}
        </div>
      </div>
    `;
  }

  card.innerHTML = `
    <div class="card-header" style="cursor: default;">
      <div class="card-header-left">
        <span class="question-num-badge">${originalNum}</span>
        <span class="question-preview-text">${questionSnippet}</span>
      </div>
      <div class="card-header-right">
        ${masteryBadgeHTML}
        <span class="status-badge ${statusClass}">${statusText}</span>
      </div>
    </div>

    <div class="card-body" style="display: block;">
      <div class="badges-row">
        ${q.years ? `<span class="year-badge">${q.years}</span>` : ''}
      </div>

      ${promptPoetryHTML}

      <h3 class="question-text">${q.question}</h3>

      <div class="answer-input-container">
        <label class="answer-label" for="textarea-${q.id}">اكتب إجابتك الكاملة قبل عرض الإجابة النموذجية:</label>
        <textarea 
          class="answer-textarea" 
          id="textarea-${q.id}" 
          placeholder="اكتب هنا إجابتك الكاملة للتمرين..."
          ${isShown ? 'disabled' : ''}
        >${tState.answers[q.id] || ""}</textarea>
      </div>

      <div class="submit-action-row">
        <button 
          class="btn btn-primary" 
          id="btn-show-${q.id}" 
          onclick="revealModelAnswer('${q.id}')"
          ${(!tState.answers[q.id] || tState.answers[q.id].trim().length === 0 || isShown) ? 'disabled' : ''}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/><circle cx="12" cy="12" r="3"/></svg>
          تمت الإجابة — أظهر الجواب النموذجي
        </button>
      </div>

      <!-- Hidden Model Answer Section -->
      <div class="model-answer-section" id="model-${q.id}" style="${isShown ? 'display:block;' : 'display:none;'}">
        <h4 class="model-answer-title">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle-2"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>
          الجواب النموذجي من المصدر:
        </h4>
        <p class="model-answer-text">${q.modelAnswer}</p>
        
        <!-- Answer Poetry (only shown after reveal) -->
        ${answerPoetryHTML}
      </div>

      <!-- Hidden Self-Assessment Section -->
      <div class="evaluation-section" id="eval-${q.id}" style="${isShown ? 'display:block;' : 'display:none;'}">
        <h4 class="eval-title">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-award"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
          ميزان التقييم الذاتي الأكاديمي (0 - 10 درجات)
        </h4>
        <p class="eval-subtitle">قارن إجابتك بالحل النموذجي أعلاه بدقة، ثم اختر الدرجة التي تستحقها على هذا التدريج الأكاديمي:</p>
        
        <div class="academic-slider-wrapper">
          <div class="academic-badge-container">
            <span class="academic-score-title">التقدير الأكاديمي:</span>
            <div class="academic-score-badge" id="score-badge-${q.id}">
              ${tState.ratings[q.id] !== undefined ? `${tState.ratings[q.id]} / 10 — ${getAcademicLabel(tState.ratings[q.id])}` : 'يرجى اختيار درجة التقييم'}
            </div>
          </div>

          <div class="academic-slider-container">
            <div class="academic-slider-track">
              <div class="academic-slider-fill" id="slider-fill-${q.id}" style="width: ${tState.ratings[q.id] !== undefined ? (tState.ratings[q.id] * 10) : 0}%;"></div>
            </div>

            <div class="academic-slider-steps">
              ${Array.from({length: 11}).map((_, i) => {
                const isSelected = tState.ratings[q.id] === i;
                const leftPos = i * 10;
                return `
                  <button 
                    class="step-node ${isSelected ? 'selected' : ''}" 
                    style="left: ${leftPos}%;" 
                    onclick="rateQuestion('${q.id}', ${i})"
                    title="تقييم بـ ${i} درجات"
                  >
                    <span class="step-dot"></span>
                    <span class="step-number">${i}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="academic-milestones">
            <span class="milestone milestone-low">تأسيس وتركيز مكثف (0-2)</span>
            <span class="milestone milestone-mid">مقبول إلى جيد (3-6)</span>
            <span class="milestone milestone-high">ممتاز ومتمكن (7-10)</span>
          </div>
        </div>

        <!-- Mastery Section -->
        <div class="mastery-section">
          <h4 class="mastery-title">تصنيف مستوى تمكنك من مهارة السؤال:</h4>
          <div class="mastery-buttons">
            <button 
              class="btn-mastery ${tState.mastery[q.id] === 'high' ? 'selected-high' : ''}" 
              onclick="setMasteryStatus('${q.id}', 'high')"
            >
              متمكن من السؤال
            </button>
            <button 
              class="btn-mastery ${tState.mastery[q.id] === 'mid' ? 'selected-mid' : ''}" 
              onclick="setMasteryStatus('${q.id}', 'mid')"
            >
              أحتاج إلى مراجعة الموضوع
            </button>
            <button 
              class="btn-mastery ${tState.mastery[q.id] === 'low' ? 'selected-low' : ''}" 
              onclick="setMasteryStatus('${q.id}', 'low')"
            >
              غير متمكن
            </button>
          </div>
        </div>

      </div>
    </div>
  `;

  container.appendChild(card);

  const textarea = card.querySelector(`.answer-textarea`);
  const btnShow = card.querySelector(`#btn-show-${q.id}`);

  if (textarea && btnShow) {
    textarea.addEventListener("input", (e) => {
      const val = e.target.value;
      tState.answers[q.id] = val;
      saveState();

      const hasText = val.trim().length > 0;

      const dot = document.querySelector(`.nav-dot[data-q-id="${q.id}"]`);
      if (dot) {
        if (hasText) dot.classList.add("answered");
        else dot.classList.remove("answered");
      }

      const pBtn = document.querySelector(`.pagination-item-btn[data-q-id="${q.id}"]`);
      if (pBtn) {
        if (hasText) {
          pBtn.classList.add("answered");
          pBtn.classList.remove("unanswered");
          const dotIcon = pBtn.querySelector(".unanswered-badge");
          if (dotIcon) {
            dotIcon.outerHTML = `
              <span class="status-indicator-badge answered-badge">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check"><path d="M20 6 9 17l-5-5"/></svg>
              </span>
            `;
          }
        } else {
          pBtn.classList.remove("answered");
          pBtn.classList.add("unanswered");
          const checkIcon = pBtn.querySelector(".answered-badge");
          if (checkIcon) {
            checkIcon.outerHTML = `<span class="status-indicator-badge unanswered-badge"></span>`;
          }
        }
      }

      btnShow.disabled = !hasText || isShown;
    });
  }
}

// Reveal Model Answer gate
window.revealModelAnswer = function(qId) {
  const tState = getActiveTopicState();
  if (!tState) return;

  const typedAnswer = (tState.answers[qId] || "").trim();
  if (!typedAnswer || tState.shownAnswers[qId] === true) return;

  tState.shownAnswers[qId] = true;
  saveState();

  const textarea = document.getElementById(`textarea-${qId}`);
  if (textarea) textarea.disabled = true;

  const btnShow = document.getElementById(`btn-show-${qId}`);
  if (btnShow) {
    btnShow.disabled = true;
    btnShow.style.display = "none";
  }

  const modelSection = document.getElementById(`model-${qId}`);
  const evalSection = document.getElementById(`eval-${qId}`);

  if (modelSection) modelSection.style.display = "block";
  if (evalSection) evalSection.style.display = "block";

  const cardHeader = document.getElementById(`card-${qId}`);
  if (cardHeader) {
    const badge = cardHeader.querySelector(".status-badge");
    if (badge) {
      badge.textContent = "تم عرض الجواب";
      badge.className = "status-badge status-viewed";
    }
  }

  // Soft update practice indicators
  const topic = window.TOPICS.find(t => t.id === state.activeTopicId);
  if (topic) {
    const answeredCount = topic.questions.filter(q => (tState.answers[q.id] || "").trim().length > 0).length;
    const progressPercent = Math.round((answeredCount / topic.questions.length) * 100);
    const progressLabels = document.querySelectorAll(".progress-label");
    if (progressLabels.length >= 2) {
      progressLabels[0].innerHTML = `<span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--madrasati-medium-purple); display: inline-block;"></span> أسئلة أجبت عليها في هذا الموضوع: ${answeredCount} من ${topic.questions.length}`;
      progressLabels[1].textContent = `${progressPercent}%`;
    }
    const innerBar = document.querySelector(".progress-bar-inner");
    if (innerBar) innerBar.style.width = `${progressPercent}%`;
  }
};

window.rateQuestion = function(qId, score) {
  const tState = getActiveTopicState();
  if (!tState) return;

  tState.ratings[qId] = score;
  saveState();

  const evalSec = document.getElementById(`eval-${qId}`);
  if (evalSec) {
    const nodes = evalSec.querySelectorAll(".step-node");
    nodes.forEach((node, i) => {
      if (i === score) node.classList.add("selected");
      else node.classList.remove("selected");
    });

    const fill = document.getElementById(`slider-fill-${qId}`);
    if (fill) fill.style.width = `${score * 10}%`;

    const badge = document.getElementById(`score-badge-${qId}`);
    if (badge) {
      badge.textContent = `${score} / 10 — ${getAcademicLabel(score)}`;
      badge.classList.remove("badge-pulse");
      void badge.offsetWidth;
      badge.classList.add("badge-pulse");
    }
  }

  const cardHeader = document.getElementById(`card-${qId}`);
  if (cardHeader) {
    const badge = cardHeader.querySelector(".status-badge");
    if (badge) {
      badge.textContent = "تم التقييم";
      badge.className = "status-badge status-rated";
    }
  }

  // Soft progress update for evaluations
  const topic = window.TOPICS.find(t => t.id === state.activeTopicId);
  if (topic) {
    const ratedCount = topic.questions.filter(q => tState.ratings[q.id] !== undefined).length;
    const ratedPercent = Math.round((ratedCount / topic.questions.length) * 100);
    const progressLabels = document.querySelectorAll(".progress-label");
    if (progressLabels.length >= 4) {
      progressLabels[2].innerHTML = `<span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--color-primary); display: inline-block;"></span> نسبة الأسئلة المقيمة في هذا الموضوع: ${ratedCount} من ${topic.questions.length}`;
      progressLabels[3].textContent = `${ratedPercent}%`;
    }
    const barInners = document.querySelectorAll(".progress-bar-inner");
    if (barInners.length >= 2) barInners[1].style.width = `${ratedPercent}%`;
  }
};

window.setMasteryStatus = function(qId, status) {
  const tState = getActiveTopicState();
  if (!tState) return;

  tState.mastery[qId] = status;
  saveState();

  const evalSec = document.getElementById(`eval-${qId}`);
  if (evalSec) {
    const btns = evalSec.querySelectorAll(".btn-mastery");
    btns.forEach((btn, idx) => {
      btn.className = "btn-mastery";
      if (idx === 0 && status === "high") btn.classList.add("selected-high");
      if (idx === 1 && status === "mid") btn.classList.add("selected-mid");
      if (idx === 2 && status === "low") btn.classList.add("selected-low");
    });
  }

  const cardHeader = document.getElementById(`card-${qId}`);
  if (cardHeader) {
    let badgeContainer = cardHeader.querySelector(".mastery-badge");
    if (!badgeContainer) {
      badgeContainer = document.createElement("span");
      badgeContainer.className = "mastery-badge";
      const statusBadge = cardHeader.querySelector(".status-badge");
      cardHeader.querySelector(".card-header-right").insertBefore(badgeContainer, statusBadge);
    }

    badgeContainer.className = "mastery-badge";
    if (status === "high") {
      badgeContainer.textContent = "متمكن";
      badgeContainer.classList.add("mastery-high");
    } else if (status === "mid") {
      badgeContainer.textContent = "يحتاج مراجعة";
      badgeContainer.classList.add("mastery-mid");
    } else if (status === "low") {
      badgeContainer.textContent = "غير متمكن";
      badgeContainer.classList.add("mastery-low");
    }
  }
};

// 6. Results Screen & Charts
function generateMasteryChartSVG(high, mid, low) {
  const maxVal = Math.max(high, mid, low, 4);
  const scaleVal = 140 / maxVal;
  
  const hHigh = high * scaleVal;
  const hMid = mid * scaleVal;
  const hLow = low * scaleVal;
  
  const yHigh = 190 - hHigh;
  const yMid = 190 - hMid;
  const yLow = 190 - hLow;

  const yTicks = [
    { y: 190, val: 0 },
    { y: 143, val: Math.round(maxVal * 0.33) },
    { y: 96, val: Math.round(maxVal * 0.67) },
    { y: 50, val: maxVal }
  ];

  return `
    <div class="recharts-wrapper" style="direction: ltr; position: relative; width: 100%; max-width: 480px; margin: 1.5rem auto; padding: 1.25rem; background: var(--color-card-bg); border: 2px solid var(--color-border); border-radius: 20px; box-shadow: var(--shadow-md);">
      <h4 style="text-align: right; font-family: var(--font-sans); font-size: 1rem; font-weight: 800; color: var(--color-text-main); margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; direction: rtl;">
        <span>📊 توزيع مستويات التمكن الأكاديمي</span>
        <span style="font-size: 0.8rem; color: var(--color-text-muted); font-weight: normal;">(تقييم تفاعلي)</span>
      </h4>
      
      <svg viewBox="0 0 450 250" width="100%" height="100%" style="overflow: visible;">
        <defs>
          <linearGradient id="colorHigh" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stop-color="#10B981" stop-opacity="0.9"/>
            <stop offset="95%" stop-color="#047857" stop-opacity="0.9"/>
          </linearGradient>
          <linearGradient id="colorMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stop-color="#F59E0B" stop-opacity="0.9"/>
            <stop offset="95%" stop-color="#B45309" stop-opacity="0.9"/>
          </linearGradient>
          <linearGradient id="colorLow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stop-color="#EF4444" stop-opacity="0.9"/>
            <stop offset="95%" stop-color="#B91C1C" stop-opacity="0.9"/>
          </linearGradient>
        </defs>

        <!-- Y-Axis Grid Lines -->
        ${yTicks.map(tick => `
          <line x1="50" y1="${tick.y}" x2="400" y2="${tick.y}" stroke="var(--color-border)" stroke-dasharray="3 3" opacity="0.5" />
          <text x="35" y="${tick.y + 4}" fill="var(--color-text-muted)" font-family="var(--font-sans)" font-size="11" text-anchor="end" font-weight="600">${tick.val}</text>
        `).join("")}

        <!-- X-Axis Line -->
        <line x1="50" y1="190" x2="400" y2="190" stroke="var(--color-border)" stroke-width="1.5" />

        <!-- High Mastery Bar Group -->
        <g class="chart-bar-group" style="cursor: pointer;">
          <rect class="chart-bar" x="90" y="${yHigh}" width="45" height="${hHigh || 2}" rx="6" ry="6" fill="url(#colorHigh)" style="transition: all 0.5s ease-out;">
            <animate attributeName="height" from="0" to="${hHigh || 2}" dur="0.8s" fill="freeze" />
            <animate attributeName="y" from="190" to="${yHigh}" dur="0.8s" fill="freeze" />
          </rect>
          <text x="112.5" y="${yHigh - 8}" fill="#10B981" font-family="var(--font-sans)" font-size="12" font-weight="800" text-anchor="middle">${high}</text>
          <g class="chart-tooltip" style="pointer-events: none;">
            <rect x="72.5" y="${yHigh - 45}" width="80" height="30" rx="6" fill="var(--madrasati-dark-ink)" opacity="0.95" />
            <text x="112.5" y="${yHigh - 26}" fill="white" font-family="var(--font-sans)" font-size="11" font-weight="bold" text-anchor="middle">متمكن: ${high}</text>
          </g>
        </g>

        <!-- Mid Mastery Bar Group -->
        <g class="chart-bar-group" style="cursor: pointer;">
          <rect class="chart-bar" x="202.5" y="${yMid}" width="45" height="${hMid || 2}" rx="6" ry="6" fill="url(#colorMid)" style="transition: all 0.5s ease-out;">
            <animate attributeName="height" from="0" to="${hMid || 2}" dur="0.8s" fill="freeze" />
            <animate attributeName="y" from="190" to="${yMid}" dur="0.8s" fill="freeze" />
          </rect>
          <text x="225" y="${yMid - 8}" fill="#F59E0B" font-family="var(--font-sans)" font-size="12" font-weight="800" text-anchor="middle">${mid}</text>
          <g class="chart-tooltip" style="pointer-events: none;">
            <rect x="180" y="${yMid - 45}" width="90" height="30" rx="6" fill="var(--madrasati-dark-ink)" opacity="0.95" />
            <text x="225" y="${yMid - 26}" fill="white" font-family="var(--font-sans)" font-size="10" font-weight="bold" text-anchor="middle">مراجعة: ${mid}</text>
          </g>
        </g>

        <!-- Low Mastery Bar Group -->
        <g class="chart-bar-group" style="cursor: pointer;">
          <rect class="chart-bar" x="315" y="${yLow}" width="45" height="${hLow || 2}" rx="6" ry="6" fill="url(#colorLow)" style="transition: all 0.5s ease-out;">
            <animate attributeName="height" from="0" to="${hLow || 2}" dur="0.8s" fill="freeze" />
            <animate attributeName="y" from="190" to="${yLow}" dur="0.8s" fill="freeze" />
          </rect>
          <text x="337.5" y="${yLow - 8}" fill="#EF4444" font-family="var(--font-sans)" font-size="12" font-weight="800" text-anchor="middle">${low}</text>
          <g class="chart-tooltip" style="pointer-events: none;">
            <rect x="292.5" y="${yLow - 45}" width="90" height="30" rx="6" fill="var(--madrasati-dark-ink)" opacity="0.95" />
            <text x="337.5" y="${yLow - 26}" fill="white" font-family="var(--font-sans)" font-size="10" font-weight="bold" text-anchor="middle">غير متمكن: ${low}</text>
          </g>
        </g>

        <!-- X-Axis Labels -->
        <text x="112.5" y="212" fill="var(--color-text-main)" font-family="var(--font-sans)" font-size="11" font-weight="bold" text-anchor="middle">متمكن</text>
        <text x="225" y="212" fill="var(--color-text-main)" font-family="var(--font-sans)" font-size="11" font-weight="bold" text-anchor="middle">يحتاج مراجعة</text>
        <text x="337.5" y="212" fill="var(--color-text-main)" font-family="var(--font-sans)" font-size="11" font-weight="bold" text-anchor="middle">غير متمكن</text>
      </svg>

      <div style="display: flex; justify-content: center; gap: 1rem; margin-top: 1rem; font-family: var(--font-sans); font-size: 0.8rem; direction: rtl; font-weight: 700;">
        <span style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 10px; height: 10px; border-radius: 2px; background: linear-gradient(#10B981, #047857); display: inline-block;"></span>
          متمكن
        </span>
        <span style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 10px; height: 10px; border-radius: 2px; background: linear-gradient(#F59E0B, #B45309); display: inline-block;"></span>
          أحتاج مراجعة
        </span>
        <span style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 10px; height: 10px; border-radius: 2px; background: linear-gradient(#EF4444, #B91C1C); display: inline-block;"></span>
          غير متمكن
        </span>
      </div>
    </div>
  `;
}

function renderResultsScreen(container) {
  const topic = window.TOPICS.find(t => t.id === state.activeTopicId);
  const tState = getActiveTopicState();
  if (!topic || !tState) {
    navigateTo("topics");
    return;
  }

  const questions = topic.questions;
  const totalQuestions = questions.length;

  const answeredCount = questions.filter(q => (tState.answers[q.id] || "").trim().length > 0).length;
  const shownCount = questions.filter(q => tState.shownAnswers[q.id]).length;
  const ratedCount = questions.filter(q => tState.ratings[q.id] !== undefined).length;
  
  const maxScore = totalQuestions * 10;
  
  let totalScore = 0;
  questions.forEach(q => {
    if (tState.ratings[q.id] !== undefined) {
      totalScore += tState.ratings[q.id];
    }
  });

  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  let masteryHigh = 0;
  let masteryMid = 0;
  let masteryLow = 0;

  questions.forEach(q => {
    const m = tState.mastery[q.id];
    if (m === "high") masteryHigh++;
    else if (m === "mid") masteryMid++;
    else if (m === "low") masteryLow++;
  });

  const unratedQuestions = [];
  questions.forEach((q, idx) => {
    if (tState.shownAnswers[q.id] && tState.ratings[q.id] === undefined) {
      unratedQuestions.push({ num: idx + 1, id: q.id });
    }
  });

  // Badge tier rendering
  let badgeHTML = "";
  if (answeredCount === totalQuestions) {
    let badgeTitle = "";
    let badgeColorClass = "";
    let badgeDesc = "";

    if (percentage >= 90) {
      badgeTitle = "وسام التميز الأدبي الذهبي";
      badgeColorClass = "badge-gold";
      badgeDesc = "ألف مبروك! لقد أتممت حل موضوع الأسئلة وحققت مستوى تمكن مذهل (90% فما فوق). أنت متمكن ومتفوق في الأدب العربي!";
    } else if (percentage >= 70) {
      badgeTitle = "وسام الإبداع اللغوي الفضي";
      badgeColorClass = "badge-silver";
      badgeDesc = "أداء رائع جداً! أتممت حل جميع الأسئلة بمهارة عالية ودقة ممتازة (70% - 89%). واصل اجتهادك لتصل إلى القمة دائماً!";
    } else {
      badgeTitle = "وسام المثابرة والاجتهاد البرونزي";
      badgeColorClass = "badge-bronze";
      badgeDesc = "أحسنت! لقد أثبتّ التزامك التام وحللت جميع الأسئلة. استمر في المراجعة لتطوير تمكنك وستحصد الذهب قريباً!";
    }

    badgeHTML = `
      <div class="achievement-badge-card ${badgeColorClass}">
        <div class="badge-ribbon">وسام التمكن الأكاديمي</div>
        <div class="badge-image-container">
          <!-- Neutral SVG trophy artwork -->
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-trophy" style="z-index: 10;"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.45 1-1 1H4v2h16v-2h-5c-.55 0-1-.45-1-1v-2.34"/><path d="M12 2a6 6 0 0 1 6 6v3.5c0 1.63-1.22 3.03-2.8 3.3l-.2.03a4 4 0 0 1-5 0l-.2-.03A3.504 3.504 0 0 1 6 11.5V8a6 6 0 0 1 6-6Z"/></svg>
        </div>
        <h3 class="badge-card-title">${badgeTitle}</h3>
        <p class="badge-card-desc">${badgeDesc}</p>
      </div>
    `;
  } else {
    badgeHTML = `
      <div class="achievement-badge-card badge-locked">
        <div class="badge-image-container">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-lock"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        </div>
        <h3 class="badge-card-title">وسام الإنجاز مغلق</h3>
        <p class="badge-card-desc">أكمل حل جميع الأسئلة لتفتح وسام التمكن والتميز وتثبت تميزك الأكاديمي في الأدب العربي!</p>
      </div>
    `;
  }

  const resultsHTML = `
    <div class="results-screen">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--color-border); padding-bottom: 0.5rem;">
        <button class="btn btn-secondary" onclick="navigateTo('topics')">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-layout-grid"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
          قائمة الموضوعات
        </button>
        <h2 class="results-title" style="margin-bottom:0;">تقرير تمكن: ${topic.title}</h2>
      </div>
      
      <div class="score-circle-container">
        <div class="score-circle">
          <span class="score-value">${totalScore}/${maxScore}</span>
          <span class="score-label">النسبة المئوية: ${percentage}%</span>
        </div>
      </div>

      ${badgeHTML}

      ${generateMasteryChartSVG(masteryHigh, masteryMid, masteryLow)}

      <div class="results-grid">
        <div class="stat-item">
          <span class="stat-label">عدد أسئلة الموضوع:</span>
          <span class="stat-val">${totalQuestions}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">الأسئلة المجابة:</span>
          <span class="stat-val">${answeredCount}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">الأجوبة النموذجية المعروضة:</span>
          <span class="stat-val">${shownCount}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">الأسئلة المقيمة:</span>
          <span class="stat-val">${ratedCount}</span>
        </div>
      </div>

      <div class="mastery-summary">
        <h3 class="mastery-summary-title">ملخص مستويات التمكن:</h3>
        <div class="mastery-summary-grid">
          <div class="mastery-sum-card high">
            <span class="mastery-sum-count">${masteryHigh}</span>
            <span class="mastery-sum-label">متمكن من السؤال</span>
          </div>
          <div class="mastery-sum-card mid">
            <span class="mastery-sum-count">${masteryMid}</span>
            <span class="mastery-sum-label">أحتاج مراجعة الموضوع</span>
          </div>
          <div class="mastery-sum-card low">
            <span class="mastery-sum-count">${masteryLow}</span>
            <span class="mastery-sum-label">غير متمكن</span>
          </div>
        </div>
      </div>

      ${unratedQuestions.length > 0 ? `
        <div class="unrated-list">
          <div class="unrated-title">لديك أسئلة معروضة الحل لم تقيّمها بعد:</div>
          <div class="unrated-items">
            ${unratedQuestions.map(q => `
              <span class="unrated-link" onclick="jumpToQuestion(${questions.findIndex(item => item.id === q.id)})">
                سؤال ${q.num}
              </span>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <div class="results-actions">
        <button class="btn btn-primary" id="btn-return-practice">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-edit-3"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          العودة للمراجعة والحل
        </button>
        <button class="btn btn-secondary" id="btn-results-reset">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-rotate-ccw"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
          إعادة محاولة هذا الموضوع
        </button>
      </div>
    </div>
  `;

  container.innerHTML = resultsHTML;

  const btnReturn = document.getElementById("btn-return-practice");
  const btnReset = document.getElementById("btn-results-reset");

  if (btnReturn) {
    btnReturn.addEventListener("click", () => navigateTo("practice"));
  }

  if (btnReset) {
    btnReset.addEventListener("click", () => promptReset());
  }
}

window.jumpToQuestion = function(idx) {
  navigateTo("practice");
  setFocusedIndex(idx);
};

// Global exports to window context
window.navigateTo = navigateTo;
window.getAcademicLabel = getAcademicLabel;
window.loadState = loadState;
window.saveState = saveState;
window.setupGlobalEvents = setupGlobalEvents;
window.applyTheme = applyTheme;
window.toggleTheme = toggleTheme;
window.performReset = performReset;
window.promptReset = promptReset;
window.renderApp = renderApp;
window.renderHomeScreen = renderHomeScreen;
window.getFilteredQuestions = getFilteredQuestions;
window.getFilteredIndex = getFilteredIndex;
window.ensureValidFilterSelection = ensureValidFilterSelection;
window.renderPracticeScreen = renderPracticeScreen;
window.renderNavigationRail = renderNavigationRail;
window.renderBottomPagination = renderBottomPagination;
window.setFocusedIndex = setFocusedIndex;
window.renderAccordionCards = renderAccordionCards;
window.renderResultsScreen = renderResultsScreen;
