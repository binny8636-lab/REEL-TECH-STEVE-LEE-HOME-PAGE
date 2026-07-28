// ============================================================
// LIGHTING LIFTER — interactions
// 1) 히어로의 드래그형 높이 데모(시그니처 인터랙션)
// 2) 모바일 내비게이션 토글
// 3) 스크롤 리빌 애니메이션
// 4) 통계 카운트업
// 5) 문의 폼 제출 처리(샘플: 실제 전송 없이 상태만 표시)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initLiftDemo();
  initNavToggle();
  markRevealTargets();
  initScrollReveal();
  initCounters();
  initContactForm();
});

/* ---------------- 히어로 드래그 높이 데모 ---------------- */
function initLiftDemo(){
  const track = document.getElementById('lift-track');
  const handle = document.getElementById('lift-handle');
  const readout = document.getElementById('lift-height');
  const hint = document.getElementById('drag-hint');
  if (!track || !handle || !readout) return;

  const HANDLE_SIZE = 56;
  const EDGE_PADDING = 20;
  const HEIGHT_MAX = 12.0; // 천장(설치) 높이, m
  const HEIGHT_MIN = 1.5;  // 작업 가능 높이, m

  let dragging = false;

  const getRange = () => {
    const trackH = track.clientHeight;
    const min = EDGE_PADDING;
    const max = trackH - EDGE_PADDING - HANDLE_SIZE;
    return { min, max };
  };

  const setPosition = (ratio) => {
    // ratio: 0 = 천장(위), 1 = 바닥(아래)
    const clamped = Math.min(Math.max(ratio, 0), 1);
    const { min, max } = getRange();
    const top = min + (max - min) * clamped;
    handle.style.top = `${top}px`;

    const height = HEIGHT_MAX - (HEIGHT_MAX - HEIGHT_MIN) * clamped;
    readout.textContent = height.toFixed(1);
    return clamped;
  };

  const ratioFromClientY = (clientY) => {
    const rect = track.getBoundingClientRect();
    const { min, max } = getRange();
    const y = clientY - rect.top - HANDLE_SIZE / 2;
    if (max === min) return 0;
    return (y - min) / (max - min);
  };

  const startDrag = (clientY) => {
    dragging = true;
    handle.style.transition = 'none';
    if (hint) hint.style.opacity = '0';
    setPosition(ratioFromClientY(clientY));
  };
  const moveDrag = (clientY) => {
    if (!dragging) return;
    setPosition(ratioFromClientY(clientY));
  };
  const endDrag = () => {
    dragging = false;
    handle.style.transition = '';
  };

  // 마우스
  handle.addEventListener('mousedown', (e) => { startDrag(e.clientY); e.preventDefault(); });
  window.addEventListener('mousemove', (e) => moveDrag(e.clientY));
  window.addEventListener('mouseup', endDrag);

  // 터치
  handle.addEventListener('touchstart', (e) => { startDrag(e.touches[0].clientY); }, { passive: true });
  window.addEventListener('touchmove', (e) => { if (dragging) moveDrag(e.touches[0].clientY); }, { passive: true });
  window.addEventListener('touchend', endDrag);

  // 키보드 접근성 (위/아래 화살표)
  let currentRatio = 0;
  handle.setAttribute('tabindex', '0');
  handle.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown'){ currentRatio = setPosition(currentRatio + 0.08); e.preventDefault(); }
    if (e.key === 'ArrowUp'){ currentRatio = setPosition(currentRatio - 0.08); e.preventDefault(); }
  });

  // 트랙 클릭 시 해당 위치로 즉시 이동
  track.addEventListener('click', (e) => {
    if (e.target === handle || handle.contains(e.target)) return;
    currentRatio = setPosition(ratioFromClientY(e.clientY));
  });

  // 초기 등장 연출: 천장 → 작업높이 → 다시 천장 (자동 시연 후 자유 조작 유도)
  requestAnimationFrame(() => {
    setPosition(0);
    setTimeout(() => {
      handle.style.transition = 'top 1.1s cubic-bezier(.16,.84,.44,1)';
      currentRatio = setPosition(1);
      setTimeout(() => {
        currentRatio = setPosition(0);
        setTimeout(() => { handle.style.transition = ''; }, 1100);
      }, 1500);
    }, 600);
  });
}

/* ---------------- 모바일 내비게이션 ---------------- */
function initNavToggle(){
  const header = document.getElementById('header');
  const toggle = document.getElementById('nav-toggle');
  if (!toggle || !header) return;

  toggle.addEventListener('click', () => {
    const isOpen = header.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
  });

  header.querySelectorAll('.main-nav a').forEach(link => {
    link.addEventListener('click', () => {
      header.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ---------------- 스크롤 리빌 대상 지정 ---------------- */
function markRevealTargets(){
  const selectors = [
    '.section-title',
    '.section-lead',
    '.problem-card',
    '.step-card',
    '.case-card',
    '.benefit-item',
    '.stat-item',
    '.contact-panel'
  ];
  document.querySelectorAll(selectors.join(',')).forEach((el, i) => {
    el.classList.add('reveal');
    const delay = Math.min(i % 4, 3) * 70;
    el.style.transitionDelay = `${delay}ms`;
  });
}

/* ---------------- 스크롤 리빌 ---------------- */
function initScrollReveal(){
  const targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || targets.length === 0){
    targets.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting){
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(el => observer.observe(el));
}

/* ---------------- 숫자 카운트업 ---------------- */
function initCounters(){
  const counters = document.querySelectorAll('.stat-number');
  if (counters.length === 0) return;

  const animate = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || '';
    const duration = 1300;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target + suffix;
    };
    requestAnimationFrame(step);
  };

  if (!('IntersectionObserver' in window)){
    counters.forEach(animate);
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting){
        animate(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });

  counters.forEach(el => observer.observe(el));
}

/* ---------------- 문의 폼 ---------------- */
function initContactForm(){
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (!form || !status) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // 샘플 단계: 실제 서버 전송 없이 유효성만 확인 후 상태 문구 표시.
    // 실 서비스 연동 시 이 부분을 fetch(API 엔드포인트) 호출로 교체하세요.
    if (!form.checkValidity()){
      status.textContent = '이름과 연락처는 꼭 남겨주세요.';
      return;
    }

    const submitBtn = form.querySelector('.form-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = '전송 중...';

    setTimeout(() => {
      status.textContent = '문의 감사합니다! 빠르면 오늘 중으로 연락드릴게요.';
      submitBtn.disabled = false;
      submitBtn.textContent = '무료 견적 요청하기';
      form.reset();
    }, 700);
  });
}
