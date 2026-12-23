// Aster Grove Café — interações
(function () {
  'use strict';

  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  // menu mobile
  var btnMenu = document.querySelector('.btn-menu');
  var menu = document.querySelector('.menu');
  if (btnMenu && menu) {
    btnMenu.addEventListener('click', function () {
      var aberto = menu.classList.toggle('aberto');
      btnMenu.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { menu.classList.remove('aberto'); });
    });
  }

  // revelar ao rolar
  var revelaveis = document.querySelectorAll('.revelar');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visivel'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    revelaveis.forEach(function (el) { obs.observe(el); });
  } else {
    revelaveis.forEach(function (el) { el.classList.add('visivel'); });
  }

  // ===== Xícara 3D: giro controlado pelo movimento horizontal (efeito câmera) =====
  var palco = document.getElementById('heroPalco');
  var video = document.getElementById('cupVideo');
  var barra = document.getElementById('heroBarra');
  var dica = document.getElementById('heroDica');
  if (palco && video) {
    var duracao = 0, alvo = 0, atual = 0, pronto = false, mexeu = false;

    // baixa como blob para o seek funcionar em qualquer servidor (GitHub Pages incluso)
    fetch('cup.mp4?v=1')
      .then(function (r) { return r.blob(); })
      .then(function (blob) {
        video.src = URL.createObjectURL(blob);
        video.addEventListener('loadedmetadata', function () {
          duracao = video.duration || 10; pronto = true; video.currentTime = 0.01;
        });
      })
      .catch(function () {
        video.src = 'cup.mp4?v=1';
        video.addEventListener('loadedmetadata', function () {
          duracao = video.duration || 10; pronto = true;
        });
      });

    // direita = 0 (início), esquerda = 1 (fim do giro) — igual ao modelo fotógrafo
    function registraX(clientX) {
      var rect = palco.getBoundingClientRect();
      var x = (clientX - rect.left) / rect.width;
      alvo = Math.max(0, Math.min(1, 1 - x));
      if (!mexeu) { mexeu = true; if (dica) dica.classList.add('sumiu'); }
    }
    palco.addEventListener('pointermove', function (e) { registraX(e.clientX); }, { passive: true });
    palco.addEventListener('mousemove', function (e) { registraX(e.clientX); }, { passive: true });
    palco.addEventListener('touchstart', function (e) { if (e.touches[0]) registraX(e.touches[0].clientX); }, { passive: true });
    palco.addEventListener('touchmove', function (e) { if (e.touches[0]) registraX(e.touches[0].clientX); }, { passive: true });
    palco.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        alvo = Math.max(0, Math.min(1, alvo + e.deltaX / 900));
        if (!mexeu) { mexeu = true; if (dica) dica.classList.add('sumiu'); }
      }
    }, { passive: true });

    var ultimoQuadro = -1;
    function anima() {
      atual += (alvo - atual) * 0.09; // suavização
      if (pronto && duracao) {
        var quadro = Math.round(atual * duracao * 24);
        if (quadro !== ultimoQuadro) {
          ultimoQuadro = quadro;
          var t = Math.min(duracao - 0.05, Math.max(0, atual * duracao));
          if (video.fastSeek) { try { video.fastSeek(t); } catch (e) { video.currentTime = t; } }
          else video.currentTime = t;
        }
      }
      // leve zoom na xícara ao chegar no fim do giro
      var zoom = 1 + Math.max(0, (atual - 0.72) / 0.28) * 0.16;
      video.style.transform = 'translateY(10%) scale(' + zoom.toFixed(3) + ')';
      if (barra) barra.style.width = (atual * 100).toFixed(1) + '%';
      requestAnimationFrame(anima);
    }
    requestAnimationFrame(anima);
  }

  // ===== Filtros do menu =====
  var filtros = document.querySelectorAll('.filtro');
  var itens = document.querySelectorAll('#menuGrid .item');
  filtros.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filtros.forEach(function (b) { b.classList.remove('ativo'); });
      btn.classList.add('ativo');
      var f = btn.getAttribute('data-filtro');
      itens.forEach(function (item) {
        var cats = (item.getAttribute('data-cat') || '').split(' ');
        item.classList.toggle('oculto', f !== 'all' && cats.indexOf(f) === -1);
      });
    });
  });

  // ===== Reserva: monta a mensagem =====
  var form = document.getElementById('reservaForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nome = document.getElementById('rNome').value.trim();
      var email = document.getElementById('rEmail').value.trim();
      var data = document.getElementById('rData').value;
      var hora = document.getElementById('rHora').value;
      var convidados = document.getElementById('rConvidados').value;
      var ok = document.getElementById('reservaOk');
      var msg = 'Hello Aster Grove Café! I would like to reserve a table.\n' +
        'Name: ' + nome + '\nEmail: ' + email + '\nDate: ' + data +
        '\nTime: ' + hora + '\nGuests: ' + convidados;
      ok.innerHTML = 'Thank you, ' + nome.split(' ')[0] + '! Your table request is ready — ' +
        '<a href="https://wa.me/15035552847?text=' + encodeURIComponent(msg) +
        '" target="_blank" rel="noopener"><strong>confirm on WhatsApp →</strong></a>';
      ok.hidden = false;
      ok.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
})();
