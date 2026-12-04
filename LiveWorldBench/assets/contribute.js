(function () {
  document.querySelectorAll('.cg-copy').forEach(function (button) {
    button.addEventListener('click', function () {
      var text = button.closest('figure').querySelector('code').textContent;
      var label = button.textContent;
      function done() { button.textContent = button.dataset.done || 'Copied'; setTimeout(function () { button.textContent = label; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
      function fallback() {
        var area = document.createElement('textarea');
        area.value = text; document.body.appendChild(area); area.select();
        try { document.execCommand('copy'); } catch (e) {}
        area.remove(); done();
      }
    });
  });
})();
