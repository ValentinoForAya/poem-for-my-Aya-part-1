/**
 * ============================================================
 *  script.js — Carta de Amor Digital para Catalina 💌
 *  Autor: Jorge (con todo el amor del mundo)
 *  Descripción: Maneja corazones flotantes en canvas, explosiones
 *  táctiles, apertura/cierre del sobre y el reproductor de música.
 * ============================================================
 */

'use strict';

/* ============================================================
   1. UTILIDADES GENERALES
   ============================================================ */

/**
 * Genera un número aleatorio entre min y max (inclusive).
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function rand(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * Selecciona un elemento del array aleatoriamente.
 * @param {Array} arr
 * @returns {*}
 */
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/* ============================================================
   2. FECHA DINÁMICA EN LA CARTA
   ============================================================ */

/**
 * Escribe la fecha actual formateada en el elemento .letter-date.
 * Ej: "Martes, 20 de mayo de 2025"
 */
function setLetterDate() {
  const dateEl = document.getElementById('letterDate');
  if (!dateEl) return;

  const now  = new Date();
const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
const str  = now.toLocaleDateString('en-US', opts);
  // Capitalizar primera letra
  dateEl.textContent = str.charAt(0).toUpperCase() + str.slice(1);
}

/* ============================================================
   3. CANVAS DE CORAZONES FLOTANTES (FONDO)
   ============================================================ */

/**
 * Gestiona los corazones animados que flotan en el fondo.
 * Usa requestAnimationFrame para una animación eficiente.
 * Limita el número de corazones para no afectar rendimiento móvil.
 */
(function initFloatingHearts() {
  const canvas = document.getElementById('heartsCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  // Emojis de corazones disponibles (variedad visual)
  const HEART_EMOJIS = ['💗', '💕', '🌸', '💖', '🩷', '✨', '💓'];

  // Máximo de corazones en pantalla a la vez (optimizado para móvil)
  const MAX_HEARTS   = 18;
  const SPAWN_RATE   = 70; // frames entre spawns

  let hearts         = [];
  let frameCount     = 0;
  let animFrameId    = null;

  /** Clase interna que representa un corazón flotante */
  class FloatingHeart {
    constructor() {
      this.reset();
    }

    reset() {
      this.x       = rand(0, canvas.width);
      this.y       = canvas.height + rand(10, 60);   // Nace bajo la pantalla
      this.size    = rand(14, 32);                   // Tamaño variado
      this.speedY  = rand(0.5, 1.6);                 // Velocidad de subida
      this.speedX  = rand(-0.4, 0.4);                // Deriva horizontal suave
      this.opacity = 0;                              // Empieza invisible
      this.maxOp   = rand(0.4, 0.85);               // Opacidad máxima individual
      this.emoji   = pick(HEART_EMOJIS);
      this.wobble  = rand(0, Math.PI * 2);           // Fase de oscilación
      this.wobbleSpeed = rand(0.015, 0.04);
      this.wobbleAmp   = rand(0.3, 1.2);
      this.alive   = true;
    }

    update() {
      this.y       -= this.speedY;
      this.wobble  += this.wobbleSpeed;
      this.x       += Math.sin(this.wobble) * this.wobbleAmp + this.speedX;

      // Fade in al aparecer (zona inferior)
      const fadeZone = canvas.height * 0.12;
      if (this.y > canvas.height - fadeZone) {
        this.opacity = Math.min(this.maxOp, this.opacity + 0.03);
      }

      // Fade out al llegar arriba (zona superior)
      if (this.y < canvas.height * 0.1) {
        this.opacity -= 0.02;
      }

      // Marca como muerto cuando ya no se ve
      if (this.opacity <= 0 && this.y < canvas.height * 0.15) {
        this.alive = false;
      }
    }

    draw() {
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.opacity);
      ctx.font        = `${this.size}px serif`;
      ctx.textAlign   = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.emoji, this.x, this.y);
      ctx.restore();
    }
  }

  /** Ajusta el tamaño del canvas al viewport actual */
  function resizeCanvas() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  /** Loop principal de animación */
  function animate() {
    // Limpia el canvas completamente
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Spawn de nuevo corazón cada N frames si no hemos llegado al límite
    if (frameCount % SPAWN_RATE === 0 && hearts.length < MAX_HEARTS) {
      hearts.push(new FloatingHeart());
    }

    // Actualiza y dibuja cada corazón
    hearts.forEach(h => {
      h.update();
      h.draw();
    });

    // Limpia los corazones "muertos" para no acumular en memoria
    hearts = hearts.filter(h => h.alive);

    frameCount++;
    animFrameId = requestAnimationFrame(animate);
  }

  // Inicia el canvas y la animación
  resizeCanvas();
  animate();

  // Reactiva el resize cuando gira el teléfono
  window.addEventListener('resize', resizeCanvas, { passive: true });
})();





/* ============================================================
   5. SOBRE Y CARTA — LÓGICA DE APERTURA / CIERRE
   ============================================================ */

/**
 * Controla la animación de apertura del sobre y la aparición
 * del overlay de la carta de amor.
 */
(function initEnvelope() {
  // Referencias a los elementos del DOM
  const envelopeWrapper = document.getElementById('envelopeWrapper');
  const envelope        = document.getElementById('envelope');
  const tapHint         = document.getElementById('tapHint');
  const letterOverlay   = document.getElementById('letterOverlay');
  const btnClose        = document.getElementById('btnCloseLetter');
  const mainScene       = document.getElementById('mainScene');

  if (!envelopeWrapper || !envelope || !letterOverlay) return;

  /** Estado actual */
  let isOpen = false;
  let isAnimating = false; // Previene doble click durante animación

  /**
   * Abre el sobre y muestra la carta.
   * Sequence: sobre se abre → espera → overlay aparece
   */
  function openEnvelope() {
    if (isOpen || isAnimating) return;
    isAnimating = true;

    // 1. Oculta el hint
    tapHint.classList.add('hidden');

    // 2. Activa animación CSS del sobre
    envelope.classList.add('is-open');

    // 3. Después de la animación del sobre, muestra el overlay
    setTimeout(() => {
      letterOverlay.classList.add('is-visible');
      // Accesibilidad: foco al botón cerrar
      btnClose.focus();
      isOpen      = true;
      isAnimating = false;
    }, 800); // Coincide con la duración de la transición CSS
  }

  /**
   * Cierra la carta y regresa el sobre a su estado cerrado.
   */
  function closeEnvelope() {
    if (!isOpen || isAnimating) return;
    isAnimating = true;

    // 1. Oculta el overlay
    letterOverlay.classList.remove('is-visible');

    // 2. Espera a que el overlay desaparezca, luego cierra el sobre
    setTimeout(() => {
      envelope.classList.remove('is-open');

      // 3. Muestra el hint de nuevo después de cerrar el sobre
      setTimeout(() => {
        tapHint.classList.remove('hidden');
        envelopeWrapper.focus(); // Devuelve el foco al sobre
        isOpen      = false;
        isAnimating = false;
      }, 600);
    }, 500);
  }

  // --- Listeners del sobre (toque + tecla Enter/Espacio para accesibilidad) ---
  envelopeWrapper.addEventListener('click', openEnvelope);

  envelopeWrapper.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openEnvelope();
    }
  });

  // --- Listener del botón cerrar ---
  btnClose.addEventListener('click', closeEnvelope);

  // --- Cerrar tocando el fondo del overlay (fuera de la carta) ---
  letterOverlay.addEventListener('click', (e) => {
    if (e.target === letterOverlay) {
      closeEnvelope();
    }
  });

  // --- Cerrar con tecla Escape ---
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      closeEnvelope();
    }
  });

})();


/* ============================================================
   6. REPRODUCTOR DE MÚSICA — FAB FLOTANTE
   ============================================================ */

/**
 * Maneja la reproducción del audio de fondo y los estados
 * visual/icono del botón flotante FAB.
 *
 * Nota: Los navegadores móviles modernos requieren que el audio
 * se inicie después de una interacción del usuario (política
 * de Autoplay). El botón FAB cumple con este requisito.
 */
(function initMusicPlayer() {
  const audio      = document.getElementById('bgMusic');
  const fabBtn     = document.getElementById('fabMusic');
  const fabIcon    = document.getElementById('fabIcon');
  const fabTooltip = document.getElementById('fabTooltip');

  if (!audio || !fabBtn) return;

  /** Estado del reproductor */
  let isPlaying = false;

  /**
   * Intenta reproducir el audio y maneja el rechazo de promesa
   * (puede pasar si el usuario no ha interactuado todavía).
   */
  function playAudio() {
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          // Reproducción iniciada con éxito
          isPlaying = true;
          updateFabUI();
        })
        .catch((err) => {
          // El navegador bloqueó el autoplay — no es un error crítico
          console.warn('Autoplay bloqueado por el navegador:', err);
          isPlaying = false;
          updateFabUI();
        });
    }
  }

  /**
   * Pausa el audio.
   */
  function pauseAudio() {
    audio.pause();
    isPlaying = false;
    updateFabUI();
  }

  /**
   * Actualiza el ícono y tooltip del FAB según el estado de reproducción.
   */
  function updateFabUI() {
    if (isPlaying) {
      fabIcon.textContent    = '🎶';        // Ícono de "pausar"
      fabTooltip.textContent = 'Pausar';
      fabBtn.classList.add('is-playing');
      fabBtn.setAttribute('aria-label', 'Pausar música');
    } else {
      fabIcon.textContent    = '🎵';        // Ícono de "reproducir"
      fabTooltip.textContent = 'Reproducir';
      fabBtn.classList.remove('is-playing');
      fabBtn.setAttribute('aria-label', 'Reproducir música');
    }
  }

  /**
   * Toggle: reproduce si está pausado, pausa si está sonando.
   */
  function toggleMusic() {
    if (isPlaying) {
      pauseAudio();
    } else {
      playAudio();
    }
  }

  // Listener principal del botón
  fabBtn.addEventListener('click', toggleMusic);

  // Ajuste de volumen: suave al inicio
  audio.volume = 0.55;

  // Si el audio termina (aunque tiene loop), actualiza el estado
  audio.addEventListener('ended', () => {
    isPlaying = false;
    updateFabUI();
  });

  // Estado inicial de la UI
  updateFabUI();

})();


/* ============================================================
   7. ESCRITURA DE LA FECHA AL CARGAR
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  setLetterDate();
});


/* ============================================================
   8. PREVENIR ZOOM Y COMPORTAMIENTOS NO DESEADOS EN iOS/ANDROID
   ============================================================ */

/**
 * Previene el doble-tap-zoom en iOS (sin bloquear el scroll).
 * Nota: ya está parcialmente cubierto por el meta viewport,
 * pero este listener es un refuerzo para zonas táctiles activas.
 */
(function preventDoubleTapZoom() {
  let lastTap = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    const GAP = 300; // ms entre taps considerados "doble tap"
    if (now - lastTap < GAP) {
      e.preventDefault();
    }
    lastTap = now;
  }, { passive: false });
})();





/*======================================================
                PREMIUM BOKEH
======================================================*/

(function(){

const layer=document.createElement("div");

layer.className="premium-bokeh";

document.body.appendChild(layer);

for(let i=0;i<30;i++){

const s=document.createElement("span");

const size=8+Math.random()*60;

s.style.width=size+"px";
s.style.height=size+"px";

s.style.left=Math.random()*100+"vw";

s.style.animationDuration=
15+Math.random()*20+"s";

s.style.animationDelay=
-Math.random()*25+"s";

s.style.opacity=.2+Math.random()*.5;

layer.appendChild(s);

}

})();
