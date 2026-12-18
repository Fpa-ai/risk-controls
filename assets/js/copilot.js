/* Risk & Controls — full-page copilot section */
(function () {
  'use strict';
  var A = window.RCApp, D = window.RCD;

  function render() {
    var chips = A.byId('copilotPageChips');
    if (chips) {
      chips.innerHTML = D.copilotPrompts.map(function (p) {
        return '<button class="chip" data-prompt="' + A.safe(p) + '">' + A.safe(p) + '</button>';
      }).join('');
    }
    A.copilot.renderPage();
    A.refreshIcons();
  }

  A.section('copilot', render);
})();
