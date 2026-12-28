(function () {
  var btn = document.getElementById('mobile-menu-btn');
  var panel = document.getElementById('mobile-menu-panel');
  if (btn && panel) {
    btn.addEventListener('click', function () {
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      panel.classList.toggle('hidden');
    });
  }
})();
