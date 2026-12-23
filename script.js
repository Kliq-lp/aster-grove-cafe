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
  // Vídeo interpolado para 60fps com quadros-chave a cada 2 quadros: o seek
  // (scrub) fica contínuo, sem os trancos do vídeo original de 24fps.
  var palco = document.getElementById('heroPalco');
  var video = document.getElementById('cupVideo');
  var barra = document.getElementById('heroBarra');
  var dica = document.getElementById('heroDica');
  if (palco && video) {
    var FPS = 60;
    var duracao = 0, alvo = 0, atual = 0, pronto = false, mexeu = false;
    var rodando = false, ultimoInstante = 0, ultimoQuadro = -1, ultimoZoom = -1;

    function marcaPronto() {
      if (pronto) return;
      duracao = video.duration || 10;
      pronto = true;
      try { video.currentTime = 0.01; } catch (e) {}
      inicia();
    }

    // Baixa o vídeo inteiro como blob antes de ativar: com tudo em memória,
    // cada seek é local e instantâneo em qualquer servidor (GitHub Pages incluso).
    fetch('cup.mp4?v=2')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (blob) {
        video.src = URL.createObjectURL(blob);
        video.load();
      })
      .catch(function () { video.src = 'cup.mp4?v=2'; video.load(); });
    video.addEventListener('loadedmetadata', marcaPronto);
    video.addEventListener('canplay', marcaPronto);

    // direita = 0 (início), esquerda = 1 (fim do giro) — igual ao modelo fotógrafo
    function registraX(clientX) {
      var rect = palco.getBoundingClientRect();
      if (!rect.width) return;
      var x = (clientX - rect.left) / rect.width;
      alvo = Math.max(0, Math.min(1, 1 - x));
      if (!mexeu) { mexeu = true; if (dica) dica.classList.add('sumiu'); }
      inicia();
    }
    palco.addEventListener('pointermove', function (e) {
      // eventos coalescidos: usa a posição mais recente do dedo/mouse,
      // sem perder movimento entre um quadro e outro
      var eventos = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      var ultimo = eventos.length ? eventos[eventos.length - 1] : e;
      registraX(ultimo.clientX);
    }, { passive: true });
    palco.addEventListener('pointerdown', function (e) { registraX(e.clientX); }, { passive: true });
    palco.addEventListener('touchstart', function (e) { if (e.touches[0]) registraX(e.touches[0].clientX); }, { passive: true });
    palco.addEventListener('touchmove', function (e) { if (e.touches[0]) registraX(e.touches[0].clientX); }, { passive: true });
    palco.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        alvo = Math.max(0, Math.min(1, alvo + e.deltaX / 900));
        if (!mexeu) { mexeu = true; if (dica) dica.classList.add('sumiu'); }
        inicia();
      }
    }, { passive: true });

    function inicia() {
      if (rodando) return;
      rodando = true;
      ultimoInstante = 0;
      requestAnimationFrame(anima);
    }

    function anima(instante) {
      // Suavização exponencial baseada no tempo real decorrido (delta time):
      // o mesmo giro suave em tela de 60Hz, 90Hz ou 120Hz, sem depender do fps.
      var dt = ultimoInstante ? Math.min(50, instante - ultimoInstante) : 16.7;
      ultimoInstante = instante;
      var k = 1 - Math.exp(-dt / 110); // constante de tempo ~110ms
      atual += (alvo - atual) * k;
      if (Math.abs(alvo - atual) < 0.00005) atual = alvo;

      if (pronto && duracao) {
        // Seek quantizado nos quadros de 60fps: só busca quando muda de quadro
        // (diferença >= meio quadro), nunca duas vezes para o mesmo quadro.
        var quadro = Math.round(atual * (duracao - 0.05) * FPS);
        if (quadro !== ultimoQuadro) {
          ultimoQuadro = quadro;
          var t = Math.max(0, Math.min(duracao - 0.05, quadro / FPS));
          if (video.fastSeek) { try { video.fastSeek(t); } catch (e) { video.currentTime = t; } }
          else video.currentTime = t;
        }
      }

      // leve zoom na xícara ao chegar no fim do giro
      var zoom = 1 + Math.max(0, (atual - 0.72) / 0.28) * 0.16;
      if (Math.abs(zoom - ultimoZoom) > 0.0004) {
        ultimoZoom = zoom;
        video.style.transform = 'translateY(10%) scale(' + zoom.toFixed(4) + ')';
      }
      if (barra) barra.style.width = (atual * 100).toFixed(2) + '%';

      // mantém o rAF ativo enquanto houver movimento; para quando assenta
      if (atual !== alvo) requestAnimationFrame(anima);
      else rodando = false;
    }
    inicia();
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
