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
   Clients marquee: duplicate the list so it loops seamlessly
   --------------------------------------------------------- */
const marqueeTrack = document.querySelector('.marquee-track');
if (marqueeTrack && !prefersReducedMotion) {
    const copy = marqueeTrack.firstElementChild.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach(link => { link.tabIndex = -1; });
    marqueeTrack.appendChild(copy);
    marqueeTrack.classList.add('looping');

    // Tabbing to a link scrolls the strip to show it; undo that when focus leaves
    const marquee = marqueeTrack.parentElement;
    marquee.addEventListener('focusout', () => { marquee.scrollLeft = 0; });
}

/* ---------------------------------------------------------
   Reveal-on-scroll animations
   --------------------------------------------------------- */
const revealTargets = document.querySelectorAll(
    '.section-header, .about-text, .about-card, .stat, .skill-category, .timeline-item, ' +
    '.marquee, .project-card, .achievement-card, .contact-info, .contact-form'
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
   Hero photo: gentle 3D tilt toward the cursor on hover
   --------------------------------------------------------- */
const profileWrap = document.querySelector('.profile-wrap');
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (profileWrap && canHover && !prefersReducedMotion) {
    const MAX_TILT = 10; // degrees

    profileWrap.addEventListener('mouseenter', () => profileWrap.classList.add('tilting'));

    profileWrap.addEventListener('mousemove', e => {
        const r = profileWrap.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;   // -0.5 .. 0.5
        const py = (e.clientY - r.top) / r.height - 0.5;
        profileWrap.style.setProperty('--ry', `${(px * MAX_TILT * 2).toFixed(2)}deg`);
        profileWrap.style.setProperty('--rx', `${(-py * MAX_TILT * 2).toFixed(2)}deg`);
    });

    profileWrap.addEventListener('mouseleave', () => {
        profileWrap.classList.remove('tilting');   // slower ease back to flat
        profileWrap.style.setProperty('--rx', '0deg');
        profileWrap.style.setProperty('--ry', '0deg');
    });
}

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

        let sent = false;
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

            sent = true;
            this.reset();
            submitButton.innerHTML = '<i class="fas fa-check"></i> <span>Sent!</span>';
            await launchMessageRocket(submitButton, data.name);
        } catch (error) {
            showNotification('Sorry, there was an error sending your message. Please try again.', 'error');
            console.error('Form submission error:', error);
        } finally {
            setTimeout(() => {
                submitButton.innerHTML = originalHTML;
                submitButton.disabled = false;
            }, sent ? 1500 : 0);
        }
    });
}

/* ---------------------------------------------------------
   "Message sent" animation: a rocket launches from the send
   button, flies up and lands in an inbox at the top of the
   screen, which then expands into the confirmation message.
   --------------------------------------------------------- */
function launchMessageRocket(button, name) {
    document.querySelectorAll('.send-dock, .send-rocket').forEach(el => el.remove());

    // Inbox dock (built with textContent so the visitor's name is never parsed as HTML)
    const dock = document.createElement('div');
    dock.className = 'send-dock';
    dock.setAttribute('role', 'status');
    dock.setAttribute('aria-live', 'polite');

    const icon = document.createElement('div');
    icon.className = 'send-dock-icon';
    icon.innerHTML = '<i class="fas fa-inbox"></i><span class="send-dock-check"><i class="fas fa-check"></i></span>';

    const text = document.createElement('div');
    text.className = 'send-dock-text';
    const copy = document.createElement('div');
    copy.className = 'send-dock-copy';
    const title = document.createElement('strong');
    title.textContent = 'Message delivered!';
    const body = document.createElement('span');
    const firstName = (name || '').trim().split(/\s+/)[0];
    body.textContent = `Thanks${firstName ? `, ${firstName}` : ''}! I'll get back to you soon.`;
    copy.append(title, body);
    text.append(copy);
    dock.append(icon, text);
    document.body.appendChild(dock);

    const dismiss = () => {
        dock.classList.remove('expanded');
        setTimeout(() => dock.classList.remove('show'), 450);
        setTimeout(() => dock.remove(), 1000);
    };
    const land = () => {
        dock.classList.add('received');
        setTimeout(() => dock.classList.add('expanded'), 350);
        // message opens at 350ms, stays fully visible for 2s, then collapses
        setTimeout(dismiss, 350 + 2000);
    };

    requestAnimationFrame(() => dock.classList.add('show'));

    // Reduced motion: skip the flight, just show the confirmation
    if (prefersReducedMotion) {
        land();
        return Promise.resolve();
    }

    return new Promise(resolve => {
        const rocket = document.createElement('div');
        rocket.className = 'send-rocket';
        rocket.innerHTML = '<i class="fas fa-rocket"></i>';
        document.body.appendChild(rocket);

        const b = button.getBoundingClientRect();
        const start = { x: b.left + b.width / 2, y: b.top + b.height / 2 };

        const IGNITE = 380;   // ms shaking on the launch pad
        const FLIGHT = 1250;  // ms in the air
        const t0 = performance.now();
        let lastSpark = 0;

        const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        const bezier = (p0, p1, p2, p3, t) => {
            const u = 1 - t;
            return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
        };

        function frame(now) {
            const elapsed = now - t0;

            // Re-read the target each frame in case the page scrolls/resizes
            const r = icon.getBoundingClientRect();
            const end = { x: r.left + r.width / 2, y: r.top + r.height / 2 };

            if (elapsed < IGNITE) {
                const k = elapsed / IGNITE;
                const shake = Math.sin(elapsed / 18) * 2.5 * k;
                rocket.style.transform =
                    `translate(${start.x + shake}px, ${start.y - 8 * k}px) rotate(-45deg) scale(${0.4 + 0.6 * k})`;
                rocket.style.opacity = String(Math.min(1, k * 2));
                requestAnimationFrame(frame);
                return;
            }

            const raw = Math.min((elapsed - IGNITE) / FLIGHT, 1);
            const t = ease(raw);

            // Launch straight up, swing across, then drop into the inbox from below
            const p1 = { x: start.x, y: start.y - 260 };
            const p2 = { x: end.x, y: end.y + 220 };
            const x = bezier(start.x, p1.x, p2.x, end.x, t);
            const y = bezier(start.y - 8, p1.y, p2.y, end.y, t);

            // Point the nose along the path (fa-rocket points up-right, i.e. -45deg)
            const t2 = Math.min(t + 0.02, 1);
            const nx = bezier(start.x, p1.x, p2.x, end.x, t2) - x;
            const ny = bezier(start.y - 8, p1.y, p2.y, end.y, t2) - y;
            const angle = (nx || ny) ? Math.atan2(ny, nx) * 180 / Math.PI + 45 : -45;

            const scale = raw > 0.82 ? 1 - (raw - 0.82) / 0.18 * 0.75 : 1;
            rocket.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${scale})`;
            rocket.style.opacity = raw > 0.94 ? String(1 - (raw - 0.94) / 0.06) : '1';

            // Exhaust sparks behind the tail
            if (now - lastSpark > 22 && raw < 0.9) {
                lastSpark = now;
                const len = Math.hypot(nx, ny) || 1;
                spawnSpark(x - (nx / len) * 16, y - (ny / len) * 16);
            }

            if (raw < 1) {
                requestAnimationFrame(frame);
            } else {
                rocket.remove();
                land();
                resolve();
            }
        }
        requestAnimationFrame(frame);
    });
}

function spawnSpark(x, y) {
    const spark = document.createElement('span');
    spark.className = 'rocket-spark';
    const size = 6 + Math.random() * 8;
    spark.style.width = spark.style.height = `${size}px`;
    spark.style.left = `${x - size / 2}px`;
    spark.style.top = `${y - size / 2}px`;
    spark.style.setProperty('--dx', `${(Math.random() - 0.5) * 24}px`);
    spark.style.setProperty('--dy', `${(Math.random() - 0.5) * 24}px`);
    spark.addEventListener('animationend', () => spark.remove());
    document.body.appendChild(spark);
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
