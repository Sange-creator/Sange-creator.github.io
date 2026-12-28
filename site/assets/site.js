const copyButton = document.querySelector('[data-copy-citation]');
if (copyButton && navigator.clipboard && window.isSecureContext) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const status = document.querySelector('[data-copy-status]');
    try {
      await navigator.clipboard.writeText(document.querySelector('#bibtex').textContent.trim());
      status.textContent = 'Citation copied.';
    } catch {
      status.textContent = 'Please select and copy the citation below.';
    }
  });
}

const revealTargets = document.querySelectorAll('[data-reveal]');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
if (revealTargets.length && !motionQuery.matches && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('scroll-motion-ready');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.01, rootMargin: '0px' });
  revealTargets.forEach(target => revealObserver.observe(target));
}

const cvPageImage = document.querySelector('#cv-page-image');
if (cvPageImage) {
  document.querySelector('.cv-page-controls').hidden = false;
  const pageDescriptions = ['education, conference paper, research experience including the ongoing conformal mmWave beam-search project', 'RerankGuard, Nepal Telecom internship, SolVote minor project, leadership, skills, certificates and references'];
  document.querySelectorAll('[data-cv-page]').forEach(button => {
    button.addEventListener('click', () => {
      const page = Number(button.dataset.cvPage);
      cvPageImage.src = `/assets/images/cv-page-${page}.webp?v=20261228`;
      cvPageImage.alt = `CV page ${page}: ${pageDescriptions[page - 1]}`;
      document.querySelectorAll('[data-cv-page]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      document.querySelector('[data-cv-status]').textContent = page === 1 ? 'Research & experience' : 'Internship, projects, skills & references';
    });
  });
}
