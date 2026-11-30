const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------
   Mobile navigation
   --------------------------------------------------------- */
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

function toggleMenu(force) {
    const open = typeof force === 'boolean' ? force : !navMenu.classList.contains('active');
    hamburger.classList.toggle('active', open);
    navMenu.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', String(open));
}

hamburger.addEventListener('click', () => toggleMenu());
hamburger.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleMenu();
    }
});

document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', () => toggleMenu(false)));

document.addEventListener('click', e => {
    if (!e.target.closest('.navbar')) toggleMenu(false);
});

/* ---------------------------------------------------------
   Smooth scrolling for in-page links
   --------------------------------------------------------- */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
    });
});

/* ---------------------------------------------------------
   Scroll-driven UI: navbar state, progress bar, active link,
   back-to-top button (batched into one rAF per frame)
   --------------------------------------------------------- */
const navbar = document.querySelector('.navbar');
const progressBar = document.querySelector('.scroll-progress');
const backToTop = document.querySelector('.back-to-top');
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    navbar.classList.toggle('scrolled', y > 40);
    if (progressBar) progressBar.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;
    if (backToTop) backToTop.classList.toggle('show', y > 600);

    let current = '';
    sections.forEach(section => {
        if (y >= section.offsetTop - 160) current = section.id;
    });
    // Bottom of page: highlight the last section
    if (max - y < 4 && sections.length) current = sections[sections.length - 1].id;

    navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
}

let ticking = false;
window.addEventListener('scroll', () => {
    if (!ticking) {
        requestAnimationFrame(() => {
            onScroll();
            ticking = false;
        });
        ticking = true;
    }
}, { passive: true });
onScroll();

if (backToTop) {
    backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
}

/* ---------------------------------------------------------
   Reveal-on-scroll animations
   --------------------------------------------------------- */
const revealTargets = document.querySelectorAll(
    '.section-header, .about-text, .about-card, .stat, .skill-category, .timeline-item, ' +
    '.project-card, .achievement-card, .contact-info, .contact-form'
);

if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                el.classList.add('visible');
                observer.unobserve(el);
                // Once revealed, drop the reveal transition + stagger delay so the
                // element's own hover transitions take over cleanly.
                const cleanup = e => {
                    if (e && e.target !== el) return;
                    el.classList.remove('reveal', 'visible');
                    el.style.transitionDelay = '';
                    el.removeEventListener('transitionend', cleanup);
                };
                el.addEventListener('transitionend', cleanup);
                setTimeout(cleanup, 1500);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealTargets.forEach(el => {
        // stagger siblings in the same grid row
        const siblings = Array.from(el.parentElement.children);
        const index = siblings.indexOf(el);
        el.style.transitionDelay = `${(index % 3) * 0.1}s`;
        el.classList.add('reveal');
        revealObserver.observe(el);
    });
}

/* ---------------------------------------------------------
   Animated counters for the stats ("~2", "2+", "30+", "86%")
   --------------------------------------------------------- */
function animateCounter(el) {
    const match = el.textContent.trim().match(/^(\D*)(\d+)(\D*)$/);
    if (!match) return;
    const [, prefix, numStr, suffix] = match;
    const target = parseInt(numStr, 10);
    const duration = 1400;
    const start = performance.now();

    function frame(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}

if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.6 });

    document.querySelectorAll('.stat h3').forEach(el => counterObserver.observe(el));
}

/* ---------------------------------------------------------
   Hero: typing effect + staggered entrance
   --------------------------------------------------------- */
function typeWriter(element, text, speed = 100) {
    let i = 0;
    element.textContent = '';
    (function type() {
        if (i < text.length) {
            element.textContent += text.charAt(i++);
            setTimeout(type, speed);
        }
    })();
}

window.addEventListener('load', () => {
    if (prefersReducedMotion) return;

    const heroTitle = document.querySelector('.hero-title .gradient-text');
    if (heroTitle) typeWriter(heroTitle, heroTitle.textContent.trim(), 110);

    const heroElements = document.querySelectorAll('.hero-content > *, .hero-image');
    heroElements.forEach((el, index) => {
        el.style.opacity = '0';
        el.style.translate = '0 30px';
        el.style.transition = 'opacity 0.7s ease, translate 0.7s ease';
        setTimeout(() => {
            el.style.opacity = '1';
            el.style.translate = '0 0';
        }, 120 + index * 140);
    });
});

/* ---------------------------------------------------------
   Contact form (posts to /api/contact)
   --------------------------------------------------------- */
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const formData = new FormData(this);
        const data = {
            name: formData.get('name'),
            email: formData.get('email'),
            subject: formData.get('subject'),
            message: formData.get('message')
        };

        if (!data.name || !data.email || !data.subject || !data.message) {
            showNotification('Please fill in all fields.', 'error');
            return;
        }

        if (!isValidEmail(data.email)) {
            showNotification('Please enter a valid email address.', 'error');
            return;
        }

        const submitButton = this.querySelector('button[type="submit"]');
        const originalHTML = submitButton.innerHTML;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Sending...</span>';
        submitButton.disabled = true;

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Something went wrong');
            }

            showNotification('Thank you for your message! I\'ll get back to you soon.', 'success');
            this.reset();
        } catch (error) {
            showNotification('Sorry, there was an error sending your message. Please try again.', 'error');
            console.error('Form submission error:', error);
        } finally {
            submitButton.innerHTML = originalHTML;
            submitButton.disabled = false;
        }
    });
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* ---------------------------------------------------------
   Toast notifications
   --------------------------------------------------------- */
function showNotification(message, type = 'info') {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();

    const colors = {
        success: 'linear-gradient(135deg, #10b981, #059669)',
        error: 'linear-gradient(135deg, #ef4444, #db2777)',
        info: 'linear-gradient(135deg, #8b5cf6, #22d3ee)'
    };

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.setAttribute('role', 'status');
    notification.textContent = message;

    Object.assign(notification.style, {
        position: 'fixed',
        top: '96px',
        right: '20px',
        padding: '14px 20px',
        borderRadius: '14px',
        color: '#fff',
        fontWeight: '500',
        zIndex: '10000',
        maxWidth: '320px',
        wordWrap: 'break-word',
        background: colors[type] || colors.info,
        boxShadow: '0 20px 40px -15px rgba(0,0,0,0.7)',
        transform: 'translateX(120%)',
        transition: 'transform 0.35s ease'
    });

    document.body.appendChild(notification);
    requestAnimationFrame(() => {
        notification.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
        notification.style.transform = 'translateX(120%)';
        setTimeout(() => notification.remove(), 350);
    }, 5000);
}

/* ---------------------------------------------------------
   Click to copy email
   --------------------------------------------------------- */
document.querySelectorAll('.contact-item').forEach(item => {
    const text = item.querySelector('p');
    if (text && text.textContent.includes('@')) {
        item.style.cursor = 'pointer';
        item.title = 'Click to copy';
        item.addEventListener('click', () => {
            navigator.clipboard.writeText(text.textContent.trim()).then(() => {
                showNotification('Email copied to clipboard!', 'success');
            });
        });
    }
});
