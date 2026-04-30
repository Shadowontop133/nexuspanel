// ─── NAV SCROLL ───
const nav = document.querySelector('.nav');
if (nav) {
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 30);
  });
}

// ─── MOBILE NAV ───
const navToggle = document.getElementById('navToggle');
const navMobile = document.getElementById('navMobile');
if (navToggle && navMobile) {
  navToggle.addEventListener('click', () => {
    navMobile.classList.toggle('open');
    const icon = navToggle.querySelector('i');
    icon.classList.toggle('fa-bars');
    icon.classList.toggle('fa-xmark');
  });
  navMobile.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navMobile.classList.remove('open');
      navToggle.querySelector('i').classList.add('fa-bars');
      navToggle.querySelector('i').classList.remove('fa-xmark');
    });
  });
}

// ─── ACTIVE NAV LINK ───
(function () {
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a, .nav-mobile a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === path || (path === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
})();

// ─── SCROLL ANIMATIONS ───
const fadeEls = document.querySelectorAll('.fade-in');
if (fadeEls.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  fadeEls.forEach(el => observer.observe(el));
}

// ─── FAQ ACCORDION ───
document.querySelectorAll('.faq-question').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const answer = item.querySelector('.faq-answer');
    const inner = item.querySelector('.faq-answer-inner');
    const isOpen = item.classList.contains('open');

    document.querySelectorAll('.faq-item.open').forEach(openItem => {
      openItem.classList.remove('open');
      openItem.querySelector('.faq-answer').style.maxHeight = '0';
    });

    if (!isOpen) {
      item.classList.add('open');
      answer.style.maxHeight = inner.scrollHeight + 'px';
    }
  });
});

// ─── CONTACT FORM ───
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const btn = contactForm.querySelector('button[type="submit"]');
    const success = document.getElementById('formSuccess');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending...';
    setTimeout(() => {
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Message Sent!';
      if (success) success.style.display = 'block';
      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Send Message';
        if (success) success.style.display = 'none';
        contactForm.reset();
      }, 4000);
    }, 1200);
  });
}

// ─── COUNTER ANIMATION ───
function animateCounter(el, target, suffix) {
  let start = null;
  const duration = 1800;
  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = target + suffix;
  };
  requestAnimationFrame(step);
}

const counters = document.querySelectorAll('[data-counter]');
if (counters.length) {
  const counterObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const el = e.target;
        animateCounter(el, parseInt(el.dataset.counter), el.dataset.suffix || '');
        counterObs.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(c => counterObs.observe(c));
}

// ─── STRIPE: BUY PLAN ────────────────────────────────────────────────────────
/**
 * buyPlan(plan)
 * Calls the backend checkout route, shows loading state on the button,
 * then redirects to Stripe Checkout. Errors show a toast notification.
 *
 * @param {string} plan  - 'starter' | 'pro' | 'premium' | 'maintenance'
 * @param {Event}  event - the click event (for btn reference)
 */
async function buyPlan(plan, event) {
  // Resolve the button that was clicked
  const btn = (event && event.currentTarget) || document.getElementById(`buy-${plan}`);
  const originalHTML = btn ? btn.innerHTML : '';

  if (btn) {
    btn.disabled = true;
    btn.classList.add('btn-loading');
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>&nbsp; Redirecting to payment...';
  }

  try {
    const res = await fetch(`/api/checkout/${plan}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      throw new Error(data.error || 'Payment system unavailable. Please try again.');
    }

    if (!data.url) {
      throw new Error('No checkout URL returned from server.');
    }

    // ✅ Redirect to Stripe Checkout
    window.location.href = data.url;

  } catch (err) {
    console.error('[NexusPanel Checkout]', err.message);
    showToast(err.message, 'error');

    if (btn) {
      btn.disabled = false;
      btn.classList.remove('btn-loading');
      btn.innerHTML = originalHTML;
    }
  }
}

// ─── TOAST NOTIFICATION SYSTEM ───────────────────────────────────────────────
/**
 * showToast(message, type)
 * Shows a premium toast notification.
 * @param {string} message
 * @param {'error'|'success'|'warning'|'info'} type
 */
function showToast(message, type = 'info') {
  // Create container if it doesn't exist
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = {
    error:   'fa-circle-exclamation',
    success: 'fa-circle-check',
    warning: 'fa-triangle-exclamation',
    info:    'fa-circle-info',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${icons[type] || icons.info}"></i>
    <span>${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()" aria-label="Close">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  container.appendChild(toast);

  // Animate in
  requestAnimationFrame(() => toast.classList.add('toast-show'));

  // Auto-dismiss after 6s
  const timer = setTimeout(() => {
    toast.classList.remove('toast-show');
    setTimeout(() => toast.remove(), 350);
  }, 6000);

  // Cancel timer if manually closed
  toast.querySelector('.toast-close').addEventListener('click', () => clearTimeout(timer));
}

// ─── CANCELLED PAYMENT DETECTION ─────────────────────────────────────────────
// Shows a dismissible banner when user returns from a cancelled Stripe session
(function detectCancelledPayment() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('cancelled') !== 'true') return;

  // Clean the URL immediately
  history.replaceState({}, '', window.location.pathname);

  // Show after short delay so page renders first
  setTimeout(() => {
    showToast('Payment cancelled — no charge was made. You can try again anytime.', 'warning');
  }, 400);
})();

