/**
 * PortfolioHub — Main JavaScript
 * ================================
 * - Dark mode toggle & persistence
 * - Animated counters
 * - Skill bar animations
 * - Dashboard section navigation
 * - Modal management
 * - AJAX API calls (achievements, projects, skills)
 * - Form validation & password strength
 * - Navbar scroll effects
 * - Mobile sidebar & hamburger menu
 * - Flash message auto-dismiss
 * - Copy portfolio URL
 * - Profile picture preview
 * - Achievement search & filter
 */

'use strict';

/* ─────────────────────────────────────────────
   DARK MODE
───────────────────────────────────────────── */
const THEME_KEY = 'portfoliohub-theme';

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'light';
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
  // Update all toggle buttons
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    const icon = btn.querySelector('i');
    if (icon) {
      icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
  });
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// Bind all theme toggles
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  document.querySelectorAll('#themeToggle').forEach(btn => {
    btn.addEventListener('click', toggleTheme);
  });
});


/* ─────────────────────────────────────────────
   NAVBAR SCROLL EFFECT
───────────────────────────────────────────── */
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar') || document.getElementById('portfolioNav');
  if (navbar) {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  }
});


/* ─────────────────────────────────────────────
   HAMBURGER MENU (Landing & Portfolio pages)
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });
  }
});


/* ─────────────────────────────────────────────
   FLASH MESSAGE AUTO-DISMISS
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    document.querySelectorAll('.flash').forEach(el => {
      el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      el.style.opacity    = '0';
      el.style.transform  = 'translateX(100px)';
      setTimeout(() => el.remove(), 500);
    });
  }, 5000);
});


/* ─────────────────────────────────────────────
   ANIMATED COUNTERS
───────────────────────────────────────────── */
function animateCounter(el) {
  const target   = parseInt(el.getAttribute('data-target'), 10);
  const duration = 1500;
  const step     = Math.ceil(target / (duration / 16));
  let   current  = 0;

  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current.toLocaleString();
    if (current >= target) clearInterval(timer);
  }, 16);
}

function initCounters() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('.counter, [data-target]').forEach(el => {
    observer.observe(el);
  });
}

document.addEventListener('DOMContentLoaded', initCounters);


/* ─────────────────────────────────────────────
   SKILL BAR ANIMATIONS
───────────────────────────────────────────── */
function initSkillBars() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const fill  = entry.target;
        const width = fill.getAttribute('data-width') || '0';
        setTimeout(() => { fill.style.width = width + '%'; }, 200);
        observer.unobserve(fill);
      }
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('.skill-fill').forEach(el => observer.observe(el));
}

document.addEventListener('DOMContentLoaded', initSkillBars);


/* ─────────────────────────────────────────────
   DASHBOARD SECTION NAVIGATION
───────────────────────────────────────────── */
function showSection(sectionId) {
  // Hide all sections
  document.querySelectorAll('.dash-section').forEach(s => s.classList.remove('active'));
  // Remove active from all sidebar links
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));

  // Show target section
  const target = document.getElementById(sectionId);
  if (target) {
    target.classList.add('active');
    // Re-animate skill bars in that section
    target.querySelectorAll('.skill-fill').forEach(fill => {
      const width = fill.getAttribute('data-width') || '0';
      fill.style.width = '0%';
      setTimeout(() => { fill.style.width = width + '%'; }, 100);
    });
    // Re-run counters
    target.querySelectorAll('.counter').forEach(el => {
      el.textContent = '0';
      animateCounter(el);
    });
  }

  // Activate sidebar link
  const link = document.querySelector(`.sidebar-link[data-section="${sectionId}"]`);
  if (link) link.classList.add('active');

  // Update topbar title
  const titles = {
    overview:     'Overview',
    achievements: 'Achievements',
    projects:     'Projects',
    skills:       'Skills',
    profile:      'Edit Profile',
  };
  const topbarTitle = document.getElementById('topbarTitle');
  if (topbarTitle) topbarTitle.textContent = titles[sectionId] || sectionId;

  // Close sidebar on mobile
  closeSidebar();
}

document.addEventListener('DOMContentLoaded', () => {
  // Sidebar link clicks
  document.querySelectorAll('.sidebar-link[data-section]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      showSection(link.getAttribute('data-section'));
    });
  });

  // Hash-based navigation
  const hash = window.location.hash.replace('#', '');
  if (hash && document.getElementById(hash)) {
    showSection(hash);
  }
});


/* ─────────────────────────────────────────────
   SIDEBAR TOGGLE (Mobile)
───────────────────────────────────────────── */
function openSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (sidebar) {
    sidebar.classList.add('open');
    getOrCreateOverlay().classList.add('open');
  }
}

function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (sidebar) {
    sidebar.classList.remove('open');
    const overlay = document.querySelector('.sidebar-overlay');
    if (overlay) overlay.classList.remove('open');
  }
}

function getOrCreateOverlay() {
  let overlay = document.querySelector('.sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.addEventListener('click', closeSidebar);
    document.body.appendChild(overlay);
  }
  return overlay;
}

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('sidebarToggle');
  const close  = document.getElementById('sidebarClose');
  if (toggle) toggle.addEventListener('click', openSidebar);
  if (close)  close.addEventListener('click', closeSidebar);
});


/* ─────────────────────────────────────────────
   MODAL MANAGEMENT
───────────────────────────────────────────── */
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
    // Reset form if exists
    const form = modal.querySelector('form');
    if (form) form.reset();
  }
}

// Close modal on overlay click
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
    document.body.style.overflow = '';
  }
});

// Close modal on Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => {
      m.classList.remove('open');
      document.body.style.overflow = '';
    });
  }
});


/* ─────────────────────────────────────────────
   ACHIEVEMENTS — CRUD
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const addForm = document.getElementById('addAchievementForm');
  if (addForm) {
    addForm.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = addForm.querySelector('[type=submit]');
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';

      const fd = new FormData(addForm);
      try {
        const res  = await fetch('/api/achievements', { method: 'POST', body: fd });
        const data = await res.json();
        if (res.ok) {
          closeModal('addAchievementModal');
          showToast('Achievement added successfully!', 'success');
          setTimeout(() => location.reload(), 800);
        } else {
          showToast(data.error || 'Failed to add achievement', 'danger');
        }
      } catch {
        showToast('Network error. Please try again.', 'danger');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-plus"></i> Add Achievement';
      }
    });
  }

  const editForm = document.getElementById('editAchievementForm');
  if (editForm) {
    editForm.addEventListener('submit', async e => {
      e.preventDefault();
      const id  = document.getElementById('editAchievementId').value;
      const btn = editForm.querySelector('[type=submit]');
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

      const fd = new FormData(editForm);
      try {
        const res  = await fetch(`/api/achievements/${id}`, { method: 'PUT', body: fd });
        const data = await res.json();
        if (res.ok) {
          closeModal('editAchievementModal');
          showToast('Achievement updated!', 'success');
          setTimeout(() => location.reload(), 800);
        } else {
          showToast(data.error || 'Failed to update', 'danger');
        }
      } catch {
        showToast('Network error.', 'danger');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
      }
    });
  }
});

async function editAchievement(id) {
  try {
    const res  = await fetch(`/api/achievements/${id}`);
    const data = await res.json();
    if (res.ok) {
      document.getElementById('editAchievementId').value = id;
      document.getElementById('editAchTitle').value      = data.title || '';
      document.getElementById('editAchDate').value       = data.date  || '';
      document.getElementById('editAchCategory').value   = data.category || '';
      document.getElementById('editAchDesc').value       = data.description || '';
      openModal('editAchievementModal');
    }
  } catch {
    showToast('Could not load achievement data.', 'danger');
  }
}

async function deleteAchievement(id) {
  if (!confirm('Are you sure you want to delete this achievement?')) return;
  try {
    const res = await fetch(`/api/achievements/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const card = document.querySelector(`.achievement-card[data-id="${id}"]`);
      if (card) {
        card.style.transition = 'all 0.3s ease';
        card.style.opacity    = '0';
        card.style.transform  = 'scale(0.9)';
        setTimeout(() => card.remove(), 300);
      }
      showToast('Achievement deleted.', 'info');
    }
  } catch {
    showToast('Failed to delete.', 'danger');
  }
}


/* ─────────────────────────────────────────────
   ACHIEVEMENTS — SEARCH & FILTER
───────────────────────────────────────────── */
function filterAchievements() {
  const q   = (document.getElementById('achievementSearch')?.value || '').toLowerCase();
  const cat = (document.getElementById('achievementCategoryFilter')?.value || '').toLowerCase();

  document.querySelectorAll('.achievement-card').forEach(card => {
    const title    = (card.getAttribute('data-title') || '').toLowerCase();
    const category = (card.getAttribute('data-category') || '').toLowerCase();
    const matchQ   = !q   || title.includes(q);
    const matchCat = !cat || category === cat;
    card.style.display = (matchQ && matchCat) ? '' : 'none';
  });
}


/* ─────────────────────────────────────────────
   PROJECTS — CRUD
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const addProjectForm = document.getElementById('addProjectForm');
  if (addProjectForm) {
    addProjectForm.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = addProjectForm.querySelector('[type=submit]');
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';

      const fd = new FormData(addProjectForm);
      try {
        const res  = await fetch('/api/projects', { method: 'POST', body: fd });
        const data = await res.json();
        if (res.ok) {
          closeModal('addProjectModal');
          showToast('Project added!', 'success');
          setTimeout(() => location.reload(), 800);
        } else {
          showToast(data.error || 'Failed to add project', 'danger');
        }
      } catch {
        showToast('Network error.', 'danger');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-plus"></i> Add Project';
      }
    });
  }
});

async function deleteProject(id) {
  if (!confirm('Delete this project?')) return;
  try {
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const card = document.querySelector(`.project-card[data-id="${id}"]`);
      if (card) {
        card.style.transition = 'all 0.3s ease';
        card.style.opacity    = '0';
        card.style.transform  = 'scale(0.9)';
        setTimeout(() => card.remove(), 300);
      }
      showToast('Project deleted.', 'info');
    }
  } catch {
    showToast('Failed to delete.', 'danger');
  }
}


/* ─────────────────────────────────────────────
   SKILLS — CRUD
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const addSkillForm = document.getElementById('addSkillForm');
  if (addSkillForm) {
    addSkillForm.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = addSkillForm.querySelector('[type=submit]');
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';

      const fd = new FormData(addSkillForm);
      try {
        const res  = await fetch('/api/skills', { method: 'POST', body: fd });
        const data = await res.json();
        if (res.ok) {
          closeModal('addSkillModal');
          showToast('Skill added!', 'success');
          setTimeout(() => location.reload(), 800);
        } else {
          showToast(data.error || 'Failed to add skill', 'danger');
        }
      } catch {
        showToast('Network error.', 'danger');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-plus"></i> Add Skill';
      }
    });
  }
});

async function deleteSkill(id) {
  if (!confirm('Delete this skill?')) return;
  try {
    const res = await fetch(`/api/skills/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const item = document.querySelector(`.skill-item[data-id="${id}"]`);
      if (item) {
        item.style.transition = 'all 0.3s ease';
        item.style.opacity    = '0';
        item.style.transform  = 'translateX(-20px)';
        setTimeout(() => item.remove(), 300);
      }
      showToast('Skill deleted.', 'info');
    }
  } catch {
    showToast('Failed to delete.', 'danger');
  }
}


/* ─────────────────────────────────────────────
   COPY PORTFOLIO URL
───────────────────────────────────────────── */
function copyPortfolioUrl() {
  const url = document.getElementById('portfolioUrl')?.textContent?.trim();
  if (!url) return;
  navigator.clipboard.writeText(url).then(() => {
    showToast('Portfolio URL copied to clipboard!', 'success');
  }).catch(() => {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('URL copied!', 'success');
  });
}


/* ─────────────────────────────────────────────
   PROFILE PICTURE PREVIEW
───────────────────────────────────────────── */
function previewProfilePic(input) {
  if (!input.files || !input.files[0]) return;
  const reader = new FileReader();
  reader.onload = e => {
    const wrapper     = document.getElementById('profilePicWrapper');
    const placeholder = document.getElementById('profilePicPlaceholder');
    let   img         = document.getElementById('profilePicPreview');

    if (!img) {
      img = document.createElement('img');
      img.id        = 'profilePicPreview';
      img.alt       = 'Profile';
      img.style.cssText = 'width:120px;height:120px;border-radius:50%;object-fit:cover;border:4px solid var(--primary)';
      if (placeholder) placeholder.replaceWith(img);
      else wrapper.insertBefore(img, wrapper.querySelector('label'));
    }
    img.src = e.target.result;
  };
  reader.readAsDataURL(input.files[0]);
}


/* ─────────────────────────────────────────────
   PASSWORD VISIBILITY TOGGLE
───────────────────────────────────────────── */
function togglePassword(inputId) {
  const input = document.getElementById(inputId);
  const icon  = document.getElementById(`${inputId}-eye`);
  if (!input) return;
  if (input.type === 'password') {
    input.type  = 'text';
    if (icon) icon.className = 'fas fa-eye-slash';
  } else {
    input.type  = 'password';
    if (icon) icon.className = 'fas fa-eye';
  }
}


/* ─────────────────────────────────────────────
   PASSWORD STRENGTH METER
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const pwInput = document.getElementById('password');
  const fill    = document.getElementById('strengthFill');
  const label   = document.getElementById('strengthLabel');
  if (!pwInput || !fill || !label) return;

  pwInput.addEventListener('input', () => {
    const val = pwInput.value;
    let score = 0;
    if (val.length >= 6)  score++;
    if (val.length >= 10) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;

    const levels = [
      { pct: '20%', color: '#f5576c', text: 'Very Weak' },
      { pct: '40%', color: '#fa709a', text: 'Weak' },
      { pct: '60%', color: '#fee140', text: 'Fair' },
      { pct: '80%', color: '#43e97b', text: 'Strong' },
      { pct: '100%',color: '#00f2fe', text: 'Very Strong' },
    ];
    const level = levels[Math.max(0, score - 1)] || levels[0];
    fill.style.width      = val ? level.pct : '0%';
    fill.style.background = level.color;
    label.textContent     = val ? level.text : '';
    label.style.color     = level.color;
  });
});


/* ─────────────────────────────────────────────
   TOAST NOTIFICATIONS (programmatic)
───────────────────────────────────────────── */
function showToast(message, type = 'info') {
  const icons = {
    success: 'fa-check-circle',
    danger:  'fa-exclamation-circle',
    warning: 'fa-exclamation-triangle',
    info:    'fa-info-circle',
  };

  let container = document.getElementById('flashContainer');
  if (!container) {
    container = document.createElement('div');
    container.id        = 'flashContainer';
    container.className = 'flash-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `flash flash-${type}`;
  toast.innerHTML = `
    <i class="fas ${icons[type] || icons.info}"></i>
    ${message}
    <button class="flash-close" onclick="this.parentElement.remove()">
      <i class="fas fa-times"></i>
    </button>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    toast.style.opacity    = '0';
    toast.style.transform  = 'translateX(100px)';
    setTimeout(() => toast.remove(), 500);
  }, 4000);
}


/* ─────────────────────────────────────────────
   SMOOTH SCROLL FOR ANCHOR LINKS
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const id = anchor.getAttribute('href').slice(1);
      const el = document.getElementById(id);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
});


/* ─────────────────────────────────────────────
   AOS-LIKE SCROLL ANIMATIONS
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity   = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('[data-aos]').forEach(el => {
    el.style.opacity    = '0';
    el.style.transform  = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    const delay = el.getAttribute('data-aos-delay');
    if (delay) el.style.transitionDelay = delay + 'ms';
    observer.observe(el);
  });
});


/* ─────────────────────────────────────────────
   FORM VALIDATION HELPERS
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Prevent double-submit on all forms
  document.querySelectorAll('form:not([id$="Form"])').forEach(form => {
    form.addEventListener('submit', () => {
      const btn = form.querySelector('[type=submit]');
      if (btn) {
        btn.disabled = true;
        const orig   = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Please wait...';
        // Re-enable after 10s as fallback
        setTimeout(() => {
          btn.disabled  = false;
          btn.innerHTML = orig;
        }, 10000);
      }
    });
  });
});


/* ─────────────────────────────────────────────
   SKILL RANGE SLIDER GRADIENT UPDATE
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.form-range').forEach(range => {
    const update = () => {
      const pct = ((range.value - range.min) / (range.max - range.min)) * 100;
      range.style.background = `linear-gradient(to right, var(--primary) 0%, var(--primary) ${pct}%, var(--border) ${pct}%)`;
    };
    range.addEventListener('input', update);
    update();
  });
});


/* ─────────────────────────────────────────────
   ACTIVE NAV LINK ON SCROLL (Portfolio page)
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.portfolio-nav-links a');
  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.style.color = link.getAttribute('href') === `#${entry.target.id}`
            ? 'var(--primary)' : '';
        });
      }
    });
  }, { threshold: 0.5 });

  sections.forEach(s => observer.observe(s));
});
