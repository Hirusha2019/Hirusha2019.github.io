// ===========================
// Particle Background
// ===========================
const canvas = document.getElementById('particleCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let particles = [];

function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

if (canvas && ctx) {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    class Particle {
        constructor() {
            this.reset();
        }
        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 2 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.5;
            this.speedY = (Math.random() - 0.5) * 0.5;
            this.opacity = Math.random() * 0.5 + 0.1;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
            if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0, 212, 255, ${this.opacity})`;
            ctx.fill();
        }
    }

    const count = Math.min(60, Math.floor((canvas.width * canvas.height) / 18000));
    for (let i = 0; i < count; i++) particles.push(new Particle());

    (function animateParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            p.update();
            p.draw();
        });
        requestAnimationFrame(animateParticles);
    })();
}

// ===========================
// Cursor Glow & Theme Switcher
// ===========================
const cursorGlow = document.getElementById('cursorGlow');
if (cursorGlow) {
    document.addEventListener('mousemove', (e) => {
        cursorGlow.style.left = e.clientX + 'px';
        cursorGlow.style.top = e.clientY + 'px';
    });
}

const themeDots = document.querySelectorAll('.theme-dot');
const savedTheme = readSavedTheme();

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('hn-theme', theme); } catch {}
    themeDots.forEach(dot => {
        dot.classList.toggle('active', dot.getAttribute('data-theme') === theme);
    });
}

applyTheme(savedTheme);
themeDots.forEach(dot => {
    dot.addEventListener('click', () => applyTheme(dot.getAttribute('data-theme')));
});

// ===========================
// Mobile Navigation & Footer Year
// ===========================
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
        navToggle.classList.toggle('active');
        navToggle.setAttribute('aria-expanded', String(navToggle.classList.contains('active')));
        navLinks.classList.toggle('active');
    });
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            navToggle.classList.remove('active');
            navToggle.setAttribute('aria-expanded', 'false');
            navLinks.classList.remove('active');
        });
    });
}

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const backToTopBtn = document.getElementById('backToTop');
if (backToTopBtn) {
    window.addEventListener('scroll', () => {
        backToTopBtn.classList.toggle('visible', window.scrollY > 400);
    });
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ===========================
// Gallery Logic & Lightbox
// ===========================
let activeProjectFilter = 'all';
let activeTypeFilter = 'all';
let lightboxItems = [];
let currentLightboxIndex = 0;

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function getYouTubeEmbedUrl(url) {
    if (!url || typeof url !== 'string') return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0` : null;
}

function normalizeMediaList(arrayField, singleField) {
    const seen = new Set();
    const items = [];

    const pushItem = (entry) => {
        if (!entry) return;
        const src = typeof entry === 'string' ? entry.trim() : (entry.src || '').trim();
        const caption = typeof entry === 'object' && entry.caption ? entry.caption : '';
        if (!src || seen.has(src)) return;
        seen.add(src);
        items.push({ src, caption });
    };

    if (Array.isArray(arrayField)) {
        arrayField.forEach(pushItem);
    }
    if (singleField) {
        pushItem(singleField);
    }
    return items;
}

function updateEmptyState(block) {
    const grid = block.querySelector('.gallery-media-grid');
    const emptyEl = block.querySelector('.gallery-empty-state');
    if (!grid || !emptyEl) return;

    const visibleItems = Array.from(grid.querySelectorAll('.gallery-media-item')).filter(
        item => item.style.display !== 'none'
    );
    emptyEl.style.display = visibleItems.length === 0 ? 'flex' : 'none';
}

function applyGalleryFilters() {
    const blocks = document.querySelectorAll('.gallery-project-block');
    blocks.forEach(block => {
        const projectKey = block.getAttribute('data-project-key');
        const matchesProject = activeProjectFilter === 'all'
            || (activeProjectFilter === 'kicad' && block.dataset.kicad === 'true')
            || projectKey === activeProjectFilter;
        block.style.display = matchesProject ? 'block' : 'none';
        block.querySelectorAll('video').forEach(video => video.pause());

        if (matchesProject) {
            const items = block.querySelectorAll('.gallery-media-item');
            items.forEach(item => {
                const mediaType = item.getAttribute('data-media-type');
                const matchesType = activeTypeFilter === 'all' || mediaType === activeTypeFilter;
                item.style.display = matchesType ? 'flex' : 'none';
            });
            updateEmptyState(block);
        }
    });
}

function rebuildLightboxList() {
    lightboxItems = [];
    document.querySelectorAll('.gallery-media-item[data-media-type="image"]').forEach(item => {
        if (item.closest('.gallery-project-block')?.style.display === 'none') return;
        if (item.style.display === 'none') return;
        const img = item.querySelector('img');
        if (!img) return;
        lightboxItems.push({
            src: img.src,
            caption: item.getAttribute('data-caption') || img.alt || ''
        });
    });
}

function openLightbox(src, caption) {
    rebuildLightboxList();
    const idx = lightboxItems.findIndex(item => item.src === src);
    currentLightboxIndex = idx >= 0 ? idx : 0;
    if (lightboxItems.length === 0) {
        lightboxItems.push({ src, caption });
    }
    renderLightbox();

    const modal = document.getElementById('lightboxModal');
    if (modal) {
        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }
}

function renderLightbox() {
    const item = lightboxItems[currentLightboxIndex];
    if (!item) return;
    const imgEl = document.getElementById('lightboxImg');
    const capEl = document.getElementById('lightboxCaption');
    if (imgEl) {
        imgEl.src = item.src;
        imgEl.alt = item.caption;
    }
    if (capEl) {
        capEl.textContent = item.caption;
    }
    const prevBtn = document.getElementById('lightboxPrev');
    const nextBtn = document.getElementById('lightboxNext');
    const showNav = lightboxItems.length > 1;
    if (prevBtn) prevBtn.style.display = showNav ? 'flex' : 'none';
    if (nextBtn) nextBtn.style.display = showNav ? 'flex' : 'none';
}

function closeLightbox() {
    const modal = document.getElementById('lightboxModal');
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}

function stepLightbox(dir) {
    if (lightboxItems.length <= 1) return;
    currentLightboxIndex = (currentLightboxIndex + dir + lightboxItems.length) % lightboxItems.length;
    renderLightbox();
}

document.getElementById('lightboxClose')?.addEventListener('click', closeLightbox);
document.getElementById('lightboxBackdrop')?.addEventListener('click', closeLightbox);
document.getElementById('lightboxPrev')?.addEventListener('click', () => stepLightbox(-1));
document.getElementById('lightboxNext')?.addEventListener('click', () => stepLightbox(1));

document.addEventListener('keydown', (e) => {
    const modal = document.getElementById('lightboxModal');
    if (!modal || !modal.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
});

async function initGallery() {
    const container = document.getElementById('galleryContainer');
    const projectFiltersEl = document.getElementById('galleryProjectFilters');
    const typeFiltersEl = document.getElementById('galleryTypeFilters');

    if (!container) return;

    try {
        const res = await fetch('projects.json?v=' + Date.now());
        if (!res.ok) throw new Error('Failed to load projects.json');
        const projects = await res.json();

        // Build project filter pills
        if (projectFiltersEl) {
            projects.forEach(p => {
                // Dedicated KiCad designs belong to the grouped KiCad tab.
                if ((p.category || '').split(/\s+/).includes('kicad')) return;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'filter-btn';
                btn.setAttribute('data-project', p.id);
                btn.textContent = p.title;
                projectFiltersEl.appendChild(btn);
            });

            projectFiltersEl.addEventListener('click', (e) => {
                const btn = e.target.closest('.filter-btn');
                if (!btn) return;
                projectFiltersEl.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeProjectFilter = btn.getAttribute('data-project') || 'all';
                applyGalleryFilters();
            });
        }

        if (typeFiltersEl) {
            typeFiltersEl.addEventListener('click', (e) => {
                const btn = e.target.closest('.filter-btn');
                if (!btn) return;
                typeFiltersEl.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeTypeFilter = btn.getAttribute('data-type') || 'all';
                applyGalleryFilters();
            });
        }

        // Render each project block
        container.innerHTML = '';
        projects.forEach(p => {
            const images = normalizeMediaList(p.images, p.image);
            const videos = normalizeMediaList(p.videos, p.video);

            const block = document.createElement('article');
            block.className = 'gallery-project-block';
            block.setAttribute('data-project-key', p.id);
            block.dataset.kicad = String((p.category || '').split(/\s+/).includes('kicad'));

            const roleHtml = p.role
                ? `<span class="project-role-badge"><i class="fas fa-user-cog"></i> ${escapeHtml(p.role)}</span>`
                : '';

            const liveBtnHtml = p.liveUrl
                ? `<a href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer" class="project-btn">
                       <i class="fas fa-arrow-up-right-from-square"></i> Live Dashboard
                   </a>`
                : '';

            const githubBtnHtml = p.githubUrl
                ? `<a href="${escapeHtml(p.githubUrl)}" target="_blank" rel="noopener noreferrer" class="project-btn">
                       <i class="fab fa-github"></i> GitHub
                   </a>`
                : '';

            block.innerHTML = `
                <div class="gallery-project-header">
                    <div class="gallery-project-meta">
                        <span class="modal-badge">${escapeHtml(p.badge || p.context || '')}</span>
                        <h2>${escapeHtml(p.title)}</h2>
                        <p class="gallery-project-context">${escapeHtml(p.context || '')}</p>
                        ${roleHtml}
                        <p class="gallery-project-desc">${escapeHtml(p.description || '')}</p>
                    </div>
                    <div class="gallery-project-actions">
                        ${liveBtnHtml}
                        ${githubBtnHtml}
                    </div>
                </div>
                <div class="gallery-media-grid"></div>
                <p class="gallery-empty-state" role="status" style="display: none">No media available for this filter.</p>
            `;

            const grid = block.querySelector('.gallery-media-grid');

            // Append Images
            images.forEach((imgObj, idx) => {
                const caption = imgObj.caption || `${p.title} — Photo ${idx + 1}`;
                const item = document.createElement('div');
                item.className = 'gallery-media-item gallery-photo-item';
                item.setAttribute('data-media-type', 'image');
                item.tabIndex = 0;
                item.setAttribute('role', 'button');
                item.setAttribute('aria-label', `View photo: ${caption}`);
                item.addEventListener('keydown', event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openLightbox(img.src, caption);
                    }
                });
                item.setAttribute('data-caption', caption);

                const img = document.createElement('img');
                img.src = imgObj.src;
                img.alt = caption;
                img.loading = 'lazy';
                img.onerror = () => {
                    item.remove();
                    updateEmptyState(block);
                };

                const overlay = document.createElement('div');
                overlay.className = 'gallery-media-overlay';
                overlay.innerHTML = `
                    <span class="gallery-media-tag"><i class="fas fa-image"></i> Photo</span>
                    <span class="gallery-zoom-icon"><i class="fas fa-expand"></i></span>
                `;

                const capBar = document.createElement('div');
                capBar.className = 'gallery-media-caption';
                capBar.textContent = caption;

                item.appendChild(img);
                item.appendChild(overlay);
                item.appendChild(capBar);
                item.addEventListener('click', () => openLightbox(img.src, caption));
                grid.appendChild(item);
            });

            // Append Videos
            videos.forEach((vidObj, idx) => {
                const caption = vidObj.caption || `${p.title} — Demo Video ${idx + 1}`;
                const ytEmbed = getYouTubeEmbedUrl(vidObj.src);

                const item = document.createElement('div');
                item.className = 'gallery-media-item gallery-video-item';
                item.setAttribute('data-media-type', 'video');
                item.setAttribute('data-caption', caption);

                if (ytEmbed) {
                    item.innerHTML = `
                        <div class="gallery-yt-wrap">
                            <iframe src="${escapeHtml(ytEmbed)}" title="${escapeHtml(caption)}"
                                frameborder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowfullscreen></iframe>
                        </div>
                        <div class="gallery-media-caption"><i class="fab fa-youtube"></i> ${escapeHtml(caption)}</div>
                    `;
                } else {
                    const videoEl = document.createElement('video');
                    videoEl.controls = true;
                    videoEl.playsInline = true;
                    videoEl.preload = 'metadata';

                    const sourceEl = document.createElement('source');
                    sourceEl.src = vidObj.src;
                    sourceEl.type = vidObj.src.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4';

                    sourceEl.onerror = () => {
                        item.remove();
                        updateEmptyState(block);
                    };
                    videoEl.onerror = () => {
                        item.remove();
                        updateEmptyState(block);
                    };

                    videoEl.appendChild(sourceEl);

                    const capBar = document.createElement('div');
                    capBar.className = 'gallery-media-caption';
                    capBar.innerHTML = `<i class="fas fa-video"></i> ${escapeHtml(caption)}`;

                    item.appendChild(videoEl);
                    item.appendChild(capBar);
                }

                grid.appendChild(item);
            });

            updateEmptyState(block);
            container.appendChild(block);
        });

        // Support deep-link query param: gallery.html?project=soil_rover
        const params = new URLSearchParams(window.location.search);
        const requestedProject = params.get('project');
        if (requestedProject && projectFiltersEl) {
            const requestedData = projects.find(project => project.id === requestedProject);
            const filterKey = (requestedData?.category || '').split(/\s+/).includes('kicad')
                ? 'kicad' : requestedProject;
            const targetBtn = Array.from(projectFiltersEl.querySelectorAll('.filter-btn'))
                .find(button => button.dataset.project === filterKey);
            if (targetBtn) targetBtn.click();
        }
    } catch (err) {
        container.innerHTML = `
            <div class="gallery-empty-state" style="display:flex;">
                <i class="fas fa-exclamation-triangle"></i>
                <span>Could not load <code>projects.json</code>. If opening locally via <code>file://</code>, please run a local server or view on GitHub Pages.</span>
            </div>
        `;
    }
}

initGallery();
