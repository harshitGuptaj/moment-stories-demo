(function () {
  try {
    if (sessionStorage.getItem('momentPortfolioShutter') !== '1') return;
    sessionStorage.removeItem('momentPortfolioShutter');
    var root = document.documentElement;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('portfolio-arriving');
    window.setTimeout(function () {
      root.classList.remove('portfolio-arriving');
    }, reduced ? 900 : 1500);
  } catch (error) {}
}());
