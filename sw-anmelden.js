// Service-Worker anmelden und für zuverlässige Updates sorgen (v176).
// Eigene Datei statt Inline-Script: dann muss der sha256-Wert in der CSP nicht bei jeder Änderung neu berechnet werden.
(function () {
  if (!('serviceWorker' in navigator)) return;
  var sw = navigator.serviceWorker;
  var geladenUm = Date.now();
  var hatteSteuerung = !!sw.controller;
  var neuLadenBeimZurueckkommen = false;

  function tippeGerade() {
    var a = document.activeElement;
    return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') && !!a.value;
  }

  // Neuer Worker hat übernommen -> neue app.js/style.css sind im Cache.
  sw.addEventListener('controllerchange', function () {
    if (!hatteSteuerung) { hatteSteuerung = true; return; } // allererste Installation: nichts zu tun
    if (Date.now() - geladenUm < 5000 && !tippeGerade()) { location.reload(); return; } // gleich beim Start: sofort
    neuLadenBeimZurueckkommen = true; // sonst nicht mitten in der Bedienung, sondern beim nächsten Öffnen
    if (typeof window.toast === 'function') { try { window.toast('Neue Version geladen – wird beim nächsten Öffnen aktiv'); } catch (_) {} }
  });

  sw.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
    // iOS hält installierte Web-Apps tagelang im Speicher. Beim Zurückholen nach Updates fragen.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      if (neuLadenBeimZurueckkommen && !tippeGerade()) { location.reload(); return; }
      reg.update().catch(function () {});
    });
    // Produktfotos für den Offline-Einkauf vorladen, wenn die App ein paar Sekunden ruhig läuft.
    setTimeout(function () {
      if (navigator.onLine && sw.controller) sw.controller.postMessage('BILDER_VORLADEN');
    }, 8000);
  }).catch(function () {});
})();
