// Theme storage may be unavailable in privacy-restricted browsers.
function readSavedTheme() {
    try {
        const theme = localStorage.getItem('hn-theme') || localStorage.getItem('portfolio_theme');
        return ['cyan', 'emerald', 'amber', 'purple'].includes(theme) ? theme : 'cyan';
    } catch {
        return 'cyan';
    }
}

(() => {
    const toggle = document.getElementById('navToggle');
    const links = document.getElementById('navLinks');
    const closeMenu = () => {
        toggle?.classList.remove('active');
        toggle?.setAttribute('aria-expanded', 'false');
        links?.classList.remove('active');
    };
    document.addEventListener('click', event => {
        if (!event.target.closest('#navbar')) closeMenu();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && toggle?.classList.contains('active')) {
            closeMenu();
            toggle.focus();
        }
    });
    window.matchMedia('(max-width: 768px)').addEventListener('change', closeMenu);

    // Keep keyboard focus inside an open dialog and return it to its opener.
    document.querySelectorAll('#projectModal, #lightboxModal').forEach(modal => {
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-label', modal.id === 'projectModal' ? 'Project details' : 'Photo viewer');
        let opener;
        let wasOpen = false;
        const focusable = () => Array.from(modal.querySelectorAll('button, a[href], input, video[controls], [tabindex="0"]'))
            .filter(element => element.getClientRects().length && !element.disabled);
        new MutationObserver(() => {
            const isOpen = modal.classList.contains('active');
            if (isOpen === wasOpen) return;
            wasOpen = isOpen;
            if (isOpen) {
                opener = document.activeElement;
                focusable()[0]?.focus();
            } else {
                opener?.focus();
            }
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
        modal.addEventListener('keydown', event => {
            if (event.key !== 'Tab') return;
            const items = focusable();
            const first = items[0];
            const last = items[items.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        });
    });
})();
