/* Keep the introduction in 2D; load the existing lesson renderers on first entry. */
(() => {
  const lessons = [
    { id: 'cellMain', load: () => import('./cell.js'), init: 'initCell', status: 'cellLoading' },
    { id: 'mitoMain', load: () => import('./mito.js'), init: 'initMito', status: 'mitoLoading' },
    { id: 'atpMain', load: () => import('./atp.js?v=20261208b'), init: 'initAtp', status: 'atpLoading' }
  ];
  const started = new Map();
  function loadVisibleLesson() {
    lessons.forEach(lesson => {
      const view = document.getElementById(lesson.id);
      if (!view || view.hidden || started.has(lesson.id)) return;
      started.set(lesson.id, lesson.load().then(module => {
        module[lesson.init]();
        window.BioI18n?.refresh();
        window.dispatchEvent(new Event('bioworldchange'));
      }).catch(error => {
        console.error('Lesson initialization failed:', lesson.id, error);
        const status = document.getElementById(lesson.status);
        if (status) {
          status.hidden = false;
          status.textContent = '课程加载失败，请刷新页面重试。';
        }
      }));
    });
  }
  window.addEventListener('bioworldchange', loadVisibleLesson);
  loadVisibleLesson();
})();
