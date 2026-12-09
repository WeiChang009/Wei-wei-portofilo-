(function () {
  'use strict';

  /* =========================================================================
     1. THREE.JS MONOCHROME LIQUID FLOW SHADER BACKGROUND
     ========================================================================= */
  function initLiquidBackground() {
    const container = document.getElementById('bg-container');
    if (!container) return;

    function startWebGL() {
      if (typeof window.THREE === 'undefined') {
        initFallbackLiquidCanvas(container);
        return;
      }

      try {
        const THREE = window.THREE;
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance'
        });

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const uniforms = {
          u_time: { value: 0.0 },
          u_resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
          u_mouse: { value: new THREE.Vector2(0.5, 0.5) }
        };

        const vertexShader = `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position, 1.0);
          }
        `;

        const fragmentShader = `
          precision highp float;
          uniform float u_time;
          uniform vec2 u_resolution;
          uniform vec2 u_mouse;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            float a = hash(i);
            float b = hash(i + vec2(1.0, 0.0));
            float c = hash(i + vec2(0.0, 1.0));
            float d = hash(i + vec2(1.0, 1.0));
            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
            for (int i = 0; i < 5; i++) {
              v += a * noise(p);
              p = rot * p * 1.95 + vec2(1.7, 9.2);
              a *= 0.5;
            }
            return v;
          }

          void main() {
            vec2 st = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
            vec2 m = (u_mouse - 0.5) * 0.35;
            float t = u_time * 0.16;

            vec2 p = st * 1.35 + m;

            vec2 q = vec2(
              fbm(p + vec2(0.0, 0.0) + t * 0.55),
              fbm(p + vec2(5.2, 1.3) - t * 0.45)
            );

            vec2 r = vec2(
              fbm(p + 3.6 * q + vec2(1.7, 9.2) + 0.35 * t),
              fbm(p + 3.6 * q + vec2(8.3, 2.8) - 0.28 * t)
            );

            float f = fbm(p + 2.8 * r);

            // Silky light sky-blue & luminous white liquid waves
            float wave = sin((f * 6.2 + r.x * 2.3 - r.y * 1.7) * 1.3) * 0.5 + 0.5;
            float ridge = pow(smoothstep(0.16, 0.94, wave), 1.35);
            float specular = pow(smoothstep(0.55, 0.98, wave), 3.2) * 0.42;
            float valley = smoothstep(0.10, 0.80, f);

            vec3 skyDeep  = vec3(0.38, 0.74, 0.97); // #61bdf7 (xanh trời rõ nét để nổi bật khúc xạ kính)
            vec3 skySoft  = vec3(0.70, 0.89, 1.00); // #b3e3ff (xanh trời nhạt dịu)
            vec3 pureWhite = vec3(1.00, 1.00, 1.00); // #ffffff (trắng sáng)

            vec3 base = mix(skyDeep, skySoft, valley);
            vec3 col = mix(base, pureWhite, clamp(ridge * 0.88 + specular, 0.0, 1.0));

            // Gentle sunlit center glow blending into soft sky blue edges
            float dist = length(st);
            col = mix(col, skySoft, smoothstep(0.55, 1.75, dist) * 0.28);
            col = clamp(col, 0.0, 1.0);

            gl_FragColor = vec4(col, 1.0);
          }
        `;

        const material = new THREE.ShaderMaterial({
          uniforms: uniforms,
          vertexShader: vertexShader,
          fragmentShader: fragmentShader
        });

        const quad = new THREE.Mesh(new THREE.PlaneBufferGeometry(2, 2), material);
        scene.add(quad);

        let targetMouseX = 0.5;
        let targetMouseY = 0.5;
        window.addEventListener('mousemove', function (e) {
          targetMouseX = e.clientX / Math.max(window.innerWidth, 1);
          targetMouseY = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
        }, { passive: true });

        window.addEventListener('resize', function () {
          renderer.setSize(window.innerWidth, window.innerHeight);
          uniforms.u_resolution.value.set(window.innerWidth, window.innerHeight);
        });

        const start = performance.now();
        function animate(now) {
          requestAnimationFrame(animate);
          uniforms.u_time.value = (now - start) * 0.001;
          uniforms.u_mouse.value.x += (targetMouseX - uniforms.u_mouse.value.x) * 0.04;
          uniforms.u_mouse.value.y += (targetMouseY - uniforms.u_mouse.value.y) * 0.04;
          renderer.render(scene, camera);
        }
        requestAnimationFrame(animate);
        requestAnimationFrame(function () {
          container.classList.add('loaded');
        });
      } catch (_err) {
        initFallbackLiquidCanvas(container);
      }
    }

    if (typeof window.THREE !== 'undefined') {
      startWebGL();
    } else {
      window.addEventListener('load', startWebGL, { once: true });
      setTimeout(function () {
        if (!container.classList.contains('loaded')) startWebGL();
      }, 600);
    }
  }

  function initFallbackLiquidCanvas(container) {
    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    function draw(t) {
      const w = canvas.width;
      const h = canvas.height;
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#bae6fd');
      bgGrad.addColorStop(0.5, '#e0f2fe');
      bgGrad.addColorStop(1, '#ffffff');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const cx = w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.00035 + i * 1.4)));
        const cy = h * (0.2 + 0.6 * (0.5 + 0.5 * Math.cos(t * 0.00028 + i * 1.1)));
        const r = Math.max(w, h) * 0.45;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        if (i % 2 === 0) {
          g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
          g.addColorStop(0.5, 'rgba(224, 242, 254, 0.35)');
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          g.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
          g.addColorStop(0.5, 'rgba(186, 230, 253, 0.25)');
          g.addColorStop(1, 'rgba(186, 230, 253, 0)');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
    container.classList.add('loaded');
  }

  /* =========================================================================
     2. SPIDER SILK ENTRANCE & CURVED SPLIT SHUTTER CURTAIN
     ========================================================================= */
  function initPreloader(onEnterCallback) {
    const loader = document.getElementById('page-loader-screen');
    const mainWrap = document.getElementById('main-portfolio-wrapper');
    const spiderWrap = document.getElementById('spider-actor-wrap');
    const uiControls = document.getElementById('loader-ui-controls');
    const progressEl = document.getElementById('loading-bar-progress');
    const hintEl = document.getElementById('loading-hint-enter');
    const radialBackdrop = document.getElementById('loader-radial-backdrop');
    const silkCanvas = document.getElementById('spider-silk-canvas');
    const silkLine = document.getElementById('spider-silk-line');
    const curtainTop = document.getElementById('curtain-top');
    const curtainBottom = document.getElementById('curtain-bottom');

    if (!loader) {
      document.body.classList.add('portfolio-entered');
      if (mainWrap) mainWrap.classList.add('revealed');
      if (onEnterCallback) onEnterCallback();
      return;
    }

    let progress = 0;
    let entered = false;

    const loadTimer = setInterval(function () {
      progress = Math.min(100, progress + Math.random() * 18 + 10);
      if (progressEl) progressEl.style.width = progress + '%';
      if (progress >= 100) {
        clearInterval(loadTimer);
        if (hintEl) {
          hintEl.textContent = 'CLICK ANYWHERE TO ENTER';
          hintEl.classList.add('ready');
        }
      }
    }, 65);

    function triggerEnter() {
      if (entered) return;
      entered = true;
      clearInterval(loadTimer);
      if (progressEl) progressEl.style.width = '100%';
      if (onEnterCallback) onEnterCallback();

      // 1. Fade out controls & backdrop
      if (uiControls) uiControls.classList.add('fade-out');
      if (radialBackdrop) radialBackdrop.style.opacity = '0';

      // 2. Shoot vertical silk thread from spider center to top edge
      if (spiderWrap && silkCanvas && silkLine) {
        const rect = spiderWrap.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height * 0.3;
        silkLine.setAttribute('x1', cx);
        silkLine.setAttribute('y1', cy);
        silkLine.setAttribute('x2', cx);
        silkLine.setAttribute('y2', '0');
        const len = Math.max(cy, 1);
        silkLine.style.strokeDasharray = len;
        silkLine.style.strokeDashoffset = len;
        silkCanvas.style.opacity = '1';
        requestAnimationFrame(function () {
          silkLine.style.strokeDashoffset = '0';
        });
      }

      // 3. Spider recoil -> zip up into ceiling
      if (spiderWrap) {
        spiderWrap.classList.add('spider-recoil');
        setTimeout(function () {
          spiderWrap.classList.remove('spider-recoil');
          spiderWrap.classList.add('spider-zipped-up');
        }, 140);
      }

      // 4. Curved shutter split morph (top & bottom black curtains curve apart)
      setTimeout(function () {
        loader.style.background = 'transparent';
        document.body.classList.add('portfolio-entered');
        if (mainWrap) mainWrap.classList.add('revealed');
        if (silkCanvas) silkCanvas.style.opacity = '0';

        const duration = 750;
        const startTime = performance.now();

        function animateCurtain(now) {
          const raw = Math.min((now - startTime) / duration, 1);
          const ease = 1 - Math.pow(1 - raw, 3);
          const edgeTop = 50 * (1 - ease);
          const ctrlTop = Math.max(-20, edgeTop - Math.sin(raw * Math.PI) * 24);
          const edgeBot = 50 + 50 * ease;
          const ctrlBot = Math.min(120, edgeBot + Math.sin(raw * Math.PI) * 24);

          if (curtainTop) {
            curtainTop.setAttribute(
              'd',
              `M 0 0 L 100 0 L 100 ${edgeTop.toFixed(2)} Q 50 ${ctrlTop.toFixed(2)} 0 ${edgeTop.toFixed(2)} Z`
            );
          }
          if (curtainBottom) {
            curtainBottom.setAttribute(
              'd',
              `M 0 100 L 100 100 L 100 ${edgeBot.toFixed(2)} Q 50 ${ctrlBot.toFixed(2)} 0 ${edgeBot.toFixed(2)} Z`
            );
          }

          if (raw < 1) {
            requestAnimationFrame(animateCurtain);
          } else {
            loader.remove();
          }
        }
        requestAnimationFrame(animateCurtain);
      }, 280);
    }

    loader.addEventListener('click', triggerEnter);
    loader.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerEnter();
      }
    });
  }

  /* =========================================================================
     3. CUSTOM CURSOR, SPOTLIGHT, & 20-LAYER ELASTIC SILK RIBBON TRAIL
     ========================================================================= */
  function initCursorAndRibbon() {
    const pointerEl = document.getElementById('custom-cursor-pointer');
    const spotlightEl = document.getElementById('cursor-spotlight');
    const fxCanvas = document.getElementById('fx-canvas');
    if (!fxCanvas) return;

    const ctx = fxCanvas.getContext('2d');
    let width = (fxCanvas.width = window.innerWidth);
    let height = (fxCanvas.height = window.innerHeight);

    window.addEventListener('resize', function () {
      width = fxCanvas.width = window.innerWidth;
      height = fxCanvas.height = window.innerHeight;
    });

    const mouse = { x: width * 0.5, y: height * 0.5, moved: false };
    const spot = { x: width * 0.5, y: height * 0.5 };

    // 20 elastic ribbon strands with spring physics
    const STRANDS = 20;
    const NODES = 24;
    const strands = [];
    for (let s = 0; s < STRANDS; s++) {
      const spring = 0.42 + 0.025 * (s / STRANDS);
      const friction = 0.5 + (s / STRANDS) * 0.04;
      const nodes = [];
      for (let n = 0; n < NODES; n++) {
        nodes.push({ x: mouse.x, y: mouse.y, vx: 0, vy: 0 });
      }
      strands.push({ spring: spring, friction: friction, nodes: nodes });
    }

    const hoverSelector = 'a, button, input, .cascade-card, .node-direct-logo, .cascade-rail-stop, .skills-tab-btn, .discord-action-circle';

    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!mouse.moved) {
        mouse.moved = true;
        for (let s = 0; s < STRANDS; s++) {
          for (let n = 0; n < NODES; n++) {
            strands[s].nodes[n].x = mouse.x;
            strands[s].nodes[n].y = mouse.y;
          }
        }
      }
      if (pointerEl) {
        pointerEl.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0px)`;
      }
      const hovering = e.target && e.target.closest && e.target.closest(hoverSelector);
      document.body.classList.toggle('cursor-hover', Boolean(hovering));
    }, { passive: true });

    window.addEventListener('mousedown', function () {
      document.body.classList.add('cursor-active');
    });
    window.addEventListener('mouseup', function () {
      document.body.classList.remove('cursor-active');
    });

    function renderLoop() {
      requestAnimationFrame(renderLoop);

      // Spotlight smooth follow
      if (spotlightEl) {
        spot.x += (mouse.x - spot.x) * 0.12;
        spot.y += (mouse.y - spot.y) * 0.12;
        spotlightEl.style.transform = `translate3d(${(spot.x - 240).toFixed(2)}px, ${(spot.y - 240).toFixed(2)}px, 0px)`;
      }

      if (!document.body.classList.contains('portfolio-entered') || !mouse.moved) return;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';

      for (let s = 0; s < STRANDS; s++) {
        const strand = strands[s];
        let spring = strand.spring;
        const first = strand.nodes[0];
        first.vx += (mouse.x - first.x) * spring;
        first.vy += (mouse.y - first.y) * spring;

        for (let n = 0; n < NODES; n++) {
          const node = strand.nodes[n];
          if (n > 0) {
            const prev = strand.nodes[n - 1];
            node.vx += (prev.x - node.x) * spring;
            node.vy += (prev.y - node.y) * spring;
            node.vx += prev.vx * 0.25;
            node.vy += prev.vy * 0.25;
          }
          node.vx *= strand.friction;
          node.vy *= strand.friction;
          node.x += node.vx;
          node.y += node.vy;
          spring *= 0.985;
        }

        ctx.beginPath();
        ctx.moveTo(strand.nodes[0].x, strand.nodes[0].y);
        for (let n = 1; n < NODES - 2; n++) {
          const curr = strand.nodes[n];
          const next = strand.nodes[n + 1];
          const xc = 0.5 * (curr.x + next.x);
          const yc = 0.5 * (curr.y + next.y);
          ctx.quadraticCurveTo(curr.x, curr.y, xc, yc);
        }
        const last = strand.nodes[NODES - 1];
        const prevLast = strand.nodes[NODES - 2];
        ctx.quadraticCurveTo(prevLast.x, prevLast.y, last.x, last.y);

        const alpha = 0.08 + (1 - s / STRANDS) * 0.14;
        ctx.strokeStyle = s % 3 === 0
          ? `rgba(255, 255, 255, ${(alpha * 1.4).toFixed(3)})`
          : `rgba(2, 132, 199, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
    }

    requestAnimationFrame(renderLoop);
  }

  /* =========================================================================
     4. HANGING CEILING NAVBAR & SCROLL-SPY
     ========================================================================= */
  function initNavbar() {
    const nav = document.getElementById('nav');
    const ceilingLine = document.getElementById('top-ceiling-line');
    const navItems = Array.from(document.querySelectorAll('.nav-item'));
    const sections = ['about', 'skills', 'projects']
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    function onScroll() {
      const isScrolled = window.scrollY > 40;
      if (nav) nav.classList.toggle('scrolled', isScrolled);
      if (ceilingLine) ceilingLine.classList.toggle('scrolled', isScrolled);

      const scrollPos = window.scrollY + window.innerHeight * 0.35;
      let activeId = '';
      for (let i = 0; i < sections.length; i++) {
        const sec = sections[i];
        if (scrollPos >= sec.offsetTop) {
          activeId = sec.id;
        }
      }
      navItems.forEach(function (item) {
        const href = item.getAttribute('href');
        item.classList.toggle('active', href === '#' + activeId);
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* =========================================================================
     5. 3D TILTING DISCORD PROFILE CARD (Right-click to pause; leave & re-enter to resume)
     ========================================================================= */
  function initDiscordCard3D() {
    const scene = document.getElementById('profile-3d-scene');
    const card = document.getElementById('discord-profile-card');
    if (!scene || !card) return;

    let tiltPaused = false;

    scene.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      tiltPaused = true;
      card.classList.add('tilt-paused');
      card.style.animation = 'none';
      card.style.transform = 'none';
    });

    scene.addEventListener('mousemove', function (e) {
      if (tiltPaused) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rotY = x * 18;
      const rotX = -y * 14;
      card.style.animation = 'none';
      card.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(1.02)`;
    });

    scene.addEventListener('mouseleave', function () {
      tiltPaused = false;
      card.classList.remove('tilt-paused');
      card.style.transform = '';
      card.style.animation = '';
    });
  }

  /* =========================================================================
     6. FLOATING MUSIC PLAYER & SYNCED LYRICS (Local Full Track)
     ========================================================================= */
  function initMusicPlayer() {
    const audio = document.getElementById('bg-music');
    const playerBar = document.getElementById('music-player-bar');
    const muteBtn = document.getElementById('volume-icon-btn');
    const volumeIcon = document.getElementById('volume-icon');
    const slider = document.getElementById('volume-slider');
    const lyricsEl = document.getElementById('music-lyrics-text');

    if (!audio || !playerBar) return { start: function () {} };

    let lastVolume = 0.35;
    audio.volume = lastVolume;

    const UNMUTED_SVG = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path>';
    const MUTED_SVG = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"></path>';

    function updateVolumeUI(val) {
      const muted = val <= 0.001;
      if (volumeIcon) volumeIcon.innerHTML = muted ? MUTED_SVG : UNMUTED_SVG;
      if (slider) slider.value = String(val);
    }

    if (slider) {
      slider.addEventListener('input', function () {
        const val = parseFloat(slider.value);
        audio.volume = val;
        if (val > 0) lastVolume = val;
        updateVolumeUI(val);
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        if (audio.volume > 0.001) {
          lastVolume = audio.volume;
          audio.volume = 0;
          updateVolumeUI(0);
        } else {
          const restore = lastVolume > 0.01 ? lastVolume : 0.35;
          audio.volume = restore;
          updateVolumeUI(restore);
          if (audio.paused) {
            audio.play().catch(function () {});
          }
        }
      });
    }

    const lyrics = Array.isArray(window.LYRICS_DATA) ? window.LYRICS_DATA : [];
    let currentLyricText = lyricsEl ? lyricsEl.textContent : '';

    function syncLyrics() {
      if (lyrics.length && lyricsEl) {
        const t = audio.currentTime || 0;
        let activeLine = lyrics[0].text;
        for (let i = 0; i < lyrics.length; i++) {
          if (t >= lyrics[i].t) {
            activeLine = lyrics[i].text;
          } else {
            break;
          }
        }
        if (activeLine !== currentLyricText) {
          currentLyricText = activeLine;
          lyricsEl.style.opacity = '0';
          lyricsEl.style.transform = 'translateY(4px)';
          setTimeout(function () {
            lyricsEl.textContent = activeLine;
            lyricsEl.style.opacity = '1';
            lyricsEl.style.transform = 'translateY(0px)';
          }, 120);
        }
      }
      requestAnimationFrame(syncLyrics);
    }
    requestAnimationFrame(syncLyrics);

    return {
      start: function () {
        playerBar.classList.add('active');
        audio.volume = lastVolume;
        updateVolumeUI(lastVolume);
        audio.currentTime = 0;
        audio.play().catch(function () {});
      }
    };
  }

  /* =========================================================================
     7. SCROLL REVEAL & ANIMATED PROFICIENCY SCORE COUNTERS
     ========================================================================= */
  function initScrollRevealAndScores() {
    const reveals = Array.from(document.querySelectorAll('.reveal'));
    const scoreBoxes = Array.from(document.querySelectorAll('.score-card-box'));

    function animateScoreBox(box) {
      if (box.dataset.counted === 'true') return;
      box.dataset.counted = 'true';
      const numEl = box.querySelector('.score-card-num');
      const fillEl = box.querySelector('.score-bar-fill');
      const target = parseInt((numEl && numEl.dataset.target) || (fillEl && fillEl.dataset.progress) || '0', 10);

      if (fillEl) {
        fillEl.style.transition = 'width 1.3s cubic-bezier(0.16, 1, 0.3, 1)';
        requestAnimationFrame(function () {
          fillEl.style.width = target + '%';
        });
      }

      if (numEl) {
        const duration = 1200;
        const start = performance.now();
        function tick(now) {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          numEl.textContent = Math.round(target * eased) + '%';
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }
    }

    if ('IntersectionObserver' in window) {
      const revealObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('active');
            revealObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });

      reveals.forEach(function (el) { revealObs.observe(el); });

      const scoreObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateScoreBox(entry.target);
            scoreObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.2 });

      scoreBoxes.forEach(function (box) { scoreObs.observe(box); });
    } else {
      reveals.forEach(function (el) { el.classList.add('active'); });
      scoreBoxes.forEach(animateScoreBox);
    }
  }

  /* =========================================================================
     8. 3D ROTATING 20-NODE SKILL CONSTELLATION
     ========================================================================= */
  function initSkillsConstellation() {
    const wrap = document.getElementById('constellation-wrap');
    const canvas = document.getElementById('skills-canvas');
    const overlay = document.getElementById('node-overlay-container');
    const tabBtns = Array.from(document.querySelectorAll('.skills-tab-btn'));

    const detailTag = document.getElementById('detail-tag');
    const detailIconWrap = document.getElementById('detail-icon-wrap');
    const detailName = document.getElementById('detail-name');
    const detailScoreVal = document.getElementById('detail-score-val');
    const detailScoreFill = document.getElementById('detail-score-fill');

    if (!wrap || !canvas || !overlay) return;

    const SKILLS = [
      {
        id: 'html5',
        name: 'HTML5 / CSS3',
        category: 'Frontend',
        score: 70,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#E34F26"><path d="M4 3l1.5 17L12 22l6.5-2L20 3H4zm13.8 5.2h-7.6l.2 2.1h7.2l-.6 6.3-4.6 1.3-4.6-1.3-.3-3.3h2.1l.1 1.6 2.7.7 2.7-.7.3-3H7.6l-.6-6.4h11.2l-.4 2.7z"></path></svg>'
      },
      {
        id: 'tailwind',
        name: 'Tailwind CSS',
        category: 'Frontend',
        score: 74,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#06B6D4"><path d="M12.001 4.8c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624C13.666 10.618 15.027 12 18.001 12c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C16.336 6.182 14.975 4.8 12.001 4.8zm-6 7.2c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624 1.177 1.194 2.538 2.576 5.512 2.576 3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C10.336 13.382 8.975 12 6.001 12z"></path></svg>'
      },
      {
        id: 'javascript',
        name: 'JavaScript',
        category: 'Frontend',
        score: 75,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28"><rect width="24" height="24" rx="4" fill="#F7DF1E"></rect><path d="M12.5 17.5c.5.8 1.2 1.3 2.3 1.3 1.2 0 1.8-.6 1.8-1.5 0-1-.7-1.4-1.9-1.9l-.7-.3c-1.9-.8-3.1-1.8-3.1-3.9 0-2 1.5-3.5 3.8-3.5 1.7 0 2.8.6 3.6 2l-1.6 1c-.4-.8-1-1.1-2-1.1-.9 0-1.5.6-1.5 1.3 0 .8.6 1.2 1.7 1.7l.7.3c2.2.9 3.4 1.9 3.4 4.1 0 2.4-1.8 3.7-4.2 3.7-2.3 0-3.7-1.1-4.4-2.5l2.1-1.1zm-6 .1c.3.5.7.9 1.5.9.8 0 1.3-.3 1.3-1.6V8h2.3v8.8c0 2.4-1.4 3.5-3.5 3.5-1.9 0-3-1-3.6-2.2l2-1z" fill="#000"></path></svg>'
      },
      {
        id: 'react',
        name: 'React',
        category: 'Frontend',
        score: 68,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#61DAFB"><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="#61DAFB" stroke-width="1.5"></ellipse><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" fill="none" stroke="#61DAFB" stroke-width="1.5"></ellipse><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" fill="none" stroke="#61DAFB" stroke-width="1.5"></ellipse><circle cx="12" cy="12" r="2" fill="#61DAFB"></circle></svg>'
      },
      {
        id: 'nextjs',
        name: 'Next.js',
        category: 'Frontend',
        score: 65,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28"><circle cx="12" cy="12" r="11" fill="#000" stroke="#fff" stroke-width="1.5"></circle><path d="M8 8v8l8-9.5V8" fill="none" stroke="#fff" stroke-width="1.5"></path><path d="M15.5 11.5v4.5" stroke="#fff" stroke-width="1.5"></path></svg>'
      },
      {
        id: 'threejs',
        name: 'Three.js',
        category: 'Frontend',
        score: 72,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="1.5"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>'
      },
      {
        id: 'python',
        name: 'Python',
        category: 'Backend',
        score: 68,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#3776AB"><path d="M12 2c-4 0-4.5 1.5-4.5 3v2h6v1H5c-2 0-3 1.5-3 4s1 4 3 4h2v-2.5c0-1.5 1-2.5 2.5-2.5h5c1.5 0 2.5-1 2.5-2.5V5c0-1.5-.5-3-5-3zm-2 2a1 1 0 110 2 1 1 0 010-2zm2 18c4 0 4.5-1.5 4.5-3v-2h-6v-1h8.5c2 0 3-1.5 3-4s-1-4-3-4h-2v2.5c0 1.5-1 2.5-2.5 2.5h-5c-1.5 0-2.5 1-2.5 2.5V19c0 1.5.5 3 5 3zm2-2a1 1 0 110-2 1 1 0 010 2z"></path></svg>'
      },
      {
        id: 'discordpy',
        name: 'discord.py',
        category: 'Backend',
        score: 82,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#5865F2"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"></path></svg>'
      },
      {
        id: 'nodejs',
        name: 'Node.js',
        category: 'Backend',
        score: 73,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#339933"><path d="M12 2l10 5.77v11.55L12 25.09 2 19.32V7.77L12 2zm0 2.31L4 8.92v9.23l8 4.62 8-4.62V8.92L12 4.31z"></path></svg>'
      },
      {
        id: 'discordjs',
        name: 'discord.js',
        category: 'Backend',
        score: 76,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#5865F2"><circle cx="12" cy="12" r="10" fill="none" stroke="#5865F2" stroke-width="1.8"></circle><path d="M16 11l-3 3-3-3" stroke="#5865F2" stroke-width="2" stroke-linecap="round"></path></svg>'
      },
      {
        id: 'golang',
        name: 'Golang',
        category: 'Backend',
        score: 66,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#00ADD8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 9.5a4 4 0 1 0 0 5h-2.5"/><path d="M17.5 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z"/><path d="M2 10h2.5M1.5 12h3M2.5 14h2"/></svg>'
      },
      {
        id: 'rust',
        name: 'Rust',
        category: 'Backend',
        score: 64,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#DEA584"><path d="M21.56 12.35l-1.07-.36.25-1.1c.09-.39-.08-.79-.43-.97l-.98-.52.56-1c.19-.34.12-.77-.18-1.03l-.84-.73.84-.77c.3-.28.36-.71.16-1.05l-.58-.98 1.05-.44c.36-.15.58-.53.53-.92l-.14-1.12 1.13-.11c.39-.04.7-.31.76-.7l.18-1.12-1.11-.23c-.39-.08-.66-.4-.66-.8V.75c0-.4-.3-.74-.7-.78l-1.12-.13-.23 1.11c-.08.39-.4.66-.8.66H17.8c-.4 0-.74-.3-.78-.7L16.89.78l-1.11.23c-.39.08-.7.39-.76.78l-.18 1.12 1.11.23c.39.08.66.4.66.8v.01c0 .4-.3.74-.7.78l-1.12.13.23-1.11c.08-.39-.18-.76-.58-.84l-1.1-.22-.37 1.07c-.13.38-.49.63-.89.61l-1.13-.06-.06 1.13c-.02.4-.27.76-.65.89l-1.07.37.22 1.1c.08.4-.18.78-.58.85l-1.1.22-.37-1.07a.9.9 0 0 0-.89-.61l-1.13.06.06-1.13a.9.9 0 0 0-.65-.89l-1.07-.37.22-1.1a.9.9 0 0 0-.58-.85l-1.1-.22-.37 1.07zM12 17.5a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11zm-2.2-8.5h2.4c1.1 0 1.8.6 1.8 1.5 0 .7-.4 1.2-1.1 1.4l1.3 2.1h-1.4l-1.1-1.9H11v1.9H9.8V9zm1.2 2.1h1.1c.4 0 .7-.2.7-.6s-.3-.6-.7-.6H11v1.2z"></path></svg>'
      },
      {
        id: 'git',
        name: 'Git / GitHub',
        category: 'Tools',
        score: 67,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#F05032"><circle cx="12" cy="12" r="10" fill="none" stroke="#F05032" stroke-width="1.8"></circle><path d="M8 8a2 2 0 100 4 2 2 0 000-4zm8 0a2 2 0 100 4 2 2 0 000-4zm-4 4a2 2 0 100 4 2 2 0 000-4z"></path></svg>'
      },
      {
        id: 'linux',
        name: 'Linux',
        category: 'Tools',
        score: 66,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#FCC624"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2v-4h2v4z"></path></svg>'
      },
      {
        id: 'mongodb',
        name: 'MongoDB',
        category: 'Tools',
        score: 69,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#47A248"><path d="M12 2C11.5 4 8 8 8 13c0 3.5 2 6 4 9 2-3 4-5.5 4-9 0-5-3.5-9-4-11zm0 16c-.8 0-1.5-.7-1.5-1.5S11.2 15 12 15s1.5.7 1.5 1.5S12.8 18 12 18z"></path></svg>'
      },
      {
        id: 'docker',
        name: 'Docker',
        category: 'Tools',
        score: 65,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="#2496ED"><path d="M13 8h2v2h-2zm-3 0h2v2h-2zm-3 0h2v2H7zm6-3h2v2h-2zm-3 0h2v2h-2zM4 14c.5-2 3-3 5-3 1 0 4 0 5 1 2-1 4-1 6 0 1.5 1 2 3 1.5 4.5C20.5 19 16 20 12 20c-5 0-8.5-2.5-8-6z"></path></svg>'
      },
      {
        id: 'webdesign',
        name: 'Web Design',
        category: 'Design',
        score: 67,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="1.8"><rect width="18" height="14" x="3" y="5" rx="3"></rect><path d="M7 9h4M7 13h10"></path></svg>'
      },
      {
        id: 'uiux',
        name: 'UI / UX',
        category: 'Design',
        score: 69,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#A259FF" stroke-width="1.8"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 3"></path></svg>'
      },
      {
        id: 'figma',
        name: 'Figma',
        category: 'Design',
        score: 66,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28"><circle cx="8" cy="6" r="3" fill="#F24E1E"></circle><circle cx="14" cy="6" r="3" fill="#FF7262"></circle><circle cx="8" cy="12" r="3" fill="#A259FF"></circle><circle cx="14" cy="12" r="3" fill="#1ABCFE"></circle><circle cx="8" cy="18" r="3" fill="#0ACF83"></circle></svg>'
      },
      {
        id: 'motion3d',
        name: '3D Motion',
        category: 'Design',
        score: 71,
        svg: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#00F0FF" stroke-width="1.8"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>'
      }
    ];

    const CATEGORY_DEFAULT = {
      all: 'discordpy',
      Frontend: 'html5',
      Backend: 'python',
      Tools: 'git',
      Design: 'webdesign'
    };

    const ctx = canvas.getContext('2d');
    let activeFilter = 'all';
    let selectedId = 'discordpy';

    // Fibonacci sphere positions
    const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
    const nodes = SKILLS.map(function (skill, idx) {
      const y = 1 - (idx / (SKILLS.length - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = GOLDEN_ANGLE * idx;
      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      const el = document.createElement('div');
      el.className = 'node-direct-logo';
      el.dataset.id = skill.id;
      el.innerHTML = `<div class="node-logo-glyph">${skill.svg}</div><div class="node-logo-tooltip">${skill.name}</div>`;
      el.addEventListener('click', function () {
        selectSkill(skill.id);
      });
      el.addEventListener('mouseenter', function () {
        selectSkill(skill.id);
      });
      overlay.appendChild(el);

      return {
        skill: skill,
        x: x,
        y: y,
        z: z,
        sx: 0,
        sy: 0,
        sz: 0,
        el: el
      };
    });

    function selectSkill(id) {
      const found = SKILLS.find(function (s) { return s.id === id; });
      if (!found) return;
      selectedId = id;

      if (detailTag) detailTag.textContent = found.category.toUpperCase();
      if (detailIconWrap) detailIconWrap.innerHTML = found.svg;
      if (detailName) detailName.textContent = found.name;
      if (detailScoreVal) detailScoreVal.textContent = found.score + '%';
      if (detailScoreFill) detailScoreFill.style.width = found.score + '%';

      nodes.forEach(function (n) {
        n.el.classList.toggle('active', n.skill.id === selectedId);
      });
    }

    function applyFilter(filter) {
      activeFilter = filter;
      tabBtns.forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.filter === filter);
      });
      const defId = CATEGORY_DEFAULT[filter] || 'discordpy';
      selectSkill(defId);
    }

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.dataset.filter || 'all');
      });
    });

    let width = 0;
    let height = 0;
    function resize() {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 300);
      height = Math.max(rect.height, 360);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    let rotX = 0.25;
    let rotY = 0.4;
    let velX = 0.0022;
    let velY = 0.0045;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    wrap.addEventListener('mousedown', function (e) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.007;
      rotX += dy * 0.007;
    }, { passive: true });
    window.addEventListener('mouseup', function () {
      dragging = false;
    });

    function animate() {
      requestAnimationFrame(animate);

      if (!dragging) {
        rotY += velY;
        rotX += velX;
      }

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      const radius = Math.min(width, height) * 0.36;
      const fov = 560;
      const cx = width * 0.5;
      const cy = height * 0.5;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        // Rotate Y then X
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;

        const scale = fov / (fov - z2 * radius);
        n.sx = cx + x1 * radius * scale;
        n.sy = cy + y2 * radius * scale;
        n.sz = z2;

        const isMatch = activeFilter === 'all' || n.skill.category === activeFilter;
        const depthAlpha = 0.48 + (z2 + 1) * 0.26;
        const finalOpacity = isMatch ? Math.min(1, depthAlpha + 0.22) : 0.2;
        const nodeScale = 0.72 + (z2 + 1) * 0.16;

        n.el.style.transform = `translate3d(${n.sx.toFixed(2)}px, ${n.sy.toFixed(2)}px, 0px) translate(-50%, -50%) scale(${nodeScale.toFixed(2)})`;
        n.el.style.zIndex = String(Math.round(12 + (z2 + 1) * 10));
        n.el.style.opacity = finalOpacity.toFixed(2);

        if (isMatch && activeFilter !== 'all') {
          n.el.style.borderColor = '#ffffff';
          n.el.style.boxShadow = '0 0 0 2.5px rgba(255, 255, 255, 0.98), 0 8px 20px rgba(0, 0, 0, 0.24)';
        } else if (n.skill.id === selectedId) {
          n.el.style.borderColor = '#ffffff';
          n.el.style.boxShadow = '0 0 0 3px rgba(255, 255, 255, 1), 0 10px 24px rgba(0, 0, 0, 0.30)';
        } else {
          n.el.style.borderColor = isMatch ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 255, 255, 0.35)';
          n.el.style.boxShadow = isMatch ? '0 6px 14px rgba(0, 0, 0, 0.18)' : 'none';
        }
      }

      // Draw connecting constellation lines (crisp charcoal on white Liquid Glass)
      ctx.clearRect(0, 0, width, height);
      const maxDist = radius * 1.12;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const aMatch = activeFilter === 'all' || a.skill.category === activeFilter;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const bMatch = activeFilter === 'all' || b.skill.category === activeFilter;
            const bothMatch = aMatch && bMatch;
            const baseAlpha = (1 - dist / maxDist) * (bothMatch ? 0.28 : 0.07);
            const depthBoost = 0.55 + ((a.sz + b.sz + 2) / 4) * 0.45;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.strokeStyle = `rgba(24, 24, 27, ${(baseAlpha * depthBoost).toFixed(3)})`;
            ctx.lineWidth = bothMatch ? 1.05 : 0.7;
            ctx.stroke();
          }
        }
      }
    }

    selectSkill('discordpy');
    requestAnimationFrame(animate);
  }

  /* =========================================================================
     9. 3D PERSPECTIVE PROJECT CASCADE DECK
     ========================================================================= */
  function initProjectCascade() {
    const viewport = document.getElementById('cascade-deck-viewport');
    const cards = Array.from(document.querySelectorAll('.cascade-card'));
    const prevBtn = document.getElementById('cascade-prev-btn');
    const nextBtn = document.getElementById('cascade-next-btn');
    const counterPill = document.getElementById('cascade-counter-pill');
    const railNum = document.getElementById('cascade-rail-num');
    const railPip = document.getElementById('cascade-rail-pip');
    const railLabel = document.getElementById('cascade-rail-label');
    const railStops = Array.from(document.querySelectorAll('.cascade-rail-stop'));

    if (!cards.length) return;

    const total = cards.length;
    let activeIndex = 0;

    function pad2(n) {
      return n < 10 ? '0' + n : String(n);
    }

    function updateDeck() {
      cards.forEach(function (card, idx) {
        const offset = (idx - activeIndex + total) % total;
        const isActive = offset === 0;
        card.classList.toggle('is-active', isActive);

        if (offset === 0) {
          card.style.transform = 'translate3d(0px, 0px, 0px) rotateX(0deg) scale(1)';
          card.style.zIndex = '10';
          card.style.opacity = '1';
          card.style.filter = 'none';
          card.style.pointerEvents = 'auto';
        } else if (offset === 1) {
          card.style.transform = 'translate3d(0px, 75px, -70px) rotateX(12deg) scale(0.92)';
          card.style.zIndex = '9';
          card.style.opacity = '0.90';
          card.style.filter = 'brightness(0.96)';
          card.style.pointerEvents = 'auto';
        } else {
          card.style.transform = 'translate3d(0px, 150px, -140px) rotateX(20deg) scale(0.84)';
          card.style.zIndex = '8';
          card.style.opacity = '0.76';
          card.style.filter = 'brightness(0.92)';
          card.style.pointerEvents = 'auto';
        }
      });

      const numStr = pad2(activeIndex + 1);
      if (counterPill) counterPill.textContent = `${numStr} / ${pad2(total)}`;
      if (railNum) {
        railNum.textContent = numStr;
        railNum.style.transform = 'scale(1.18)';
        setTimeout(function () { railNum.style.transform = 'scale(1)'; }, 180);
      }
      if (railPip) {
        const pct = total > 1 ? (activeIndex / (total - 1)) * 100 : 0;
        railPip.style.top = pct + '%';
      }
      if (railLabel) {
        railLabel.textContent = cards[activeIndex].dataset.label || '';
      }
    }

    function goTo(index) {
      activeIndex = ((index % total) + total) % total;
      updateDeck();
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(activeIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(activeIndex + 1); });

    railStops.forEach(function (stop) {
      stop.addEventListener('click', function () {
        const idx = parseInt(stop.dataset.idx || '0', 10);
        goTo(idx);
      });
    });

    cards.forEach(function (card, idx) {
      const shine = card.querySelector('.cascade-card-shine');
      card.addEventListener('mousemove', function (e) {
        if (!shine || !card.classList.contains('is-active')) return;
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        shine.style.background = `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgba(255, 255, 255, 0.65), transparent 62%)`;
      });
      card.addEventListener('mouseleave', function () {
        if (shine) {
          shine.style.background = 'radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.55), transparent 65%)';
        }
      });

      card.addEventListener('click', function () {
        if (idx !== activeIndex) {
          goTo(idx);
          return;
        }
        const link = card.dataset.link;
        if (!link) return;
        if (link === '#top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          window.open(link, '_blank', 'noopener,noreferrer');
        }
      });
    });

    // Drag / swipe support on viewport
    if (viewport) {
      let startY = null;
      viewport.addEventListener('pointerdown', function (e) {
        if (e.target.closest && e.target.closest('.cascade-scrubber-rail')) return;
        startY = e.clientY;
      });
      viewport.addEventListener('pointerup', function (e) {
        if (startY === null) return;
        const dy = e.clientY - startY;
        startY = null;
        if (Math.abs(dy) > 45) {
          goTo(dy < 0 ? activeIndex + 1 : activeIndex - 1);
        }
      });
    }

    updateDeck();
  }

  /* =========================================================================
     10. OPTICAL LIQUID GLASS DISPLACEMENT MAP GENERATOR
     ========================================================================= */
  function initLiquidGlassOptics() {
    function buildRoundedBevelMap(w, h, cornerRadius, bevelWidth) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(w, h);
      const data = img.data;

      const hx = w * 0.5 - cornerRadius;
      const hy = h * 0.5 - cornerRadius;

      for (let y = 0; y < h; y++) {
        const py = y + 0.5 - h * 0.5;
        for (let x = 0; x < w; x++) {
          const px = x + 0.5 - w * 0.5;

          const qx = Math.abs(px) - hx;
          const qy = Math.abs(py) - hy;
          const ox = Math.max(qx, 0);
          const oy = Math.max(qy, 0);
          const outsideDist = Math.hypot(ox, oy);
          const insideDist = Math.min(Math.max(qx, qy), 0);
          // Positive distance inward from rounded-rect boundary
          const distFromEdge = cornerRadius - (outsideDist + insideDist);

          let dx = 0;
          let dy = 0;

          if (distFromEdge >= 0 && distFromEdge < bevelWidth) {
            // Compute outward unit normal of rounded-rect SDF
            let nx = 0;
            let ny = 0;
            if (outsideDist > 0.0001) {
              nx = (ox / outsideDist) * (px >= 0 ? 1 : -1);
              ny = (oy / outsideDist) * (py >= 0 ? 1 : -1);
            } else if (qx > qy) {
              nx = px >= 0 ? 1 : -1;
            } else {
              ny = py >= 0 ? 1 : -1;
            }

            // Smooth convex droplet lens refraction curve (strong near edge, zero in flat center)
            const t = 1 - distFromEdge / bevelWidth;
            const bend = Math.sin(t * Math.PI * 0.5) * Math.pow(t, 1.35);
            dx = -nx * bend;
            dy = -ny * bend;
          }

          const idx = (y * w + x) * 4;
          data[idx] = Math.round(128 + dx * 124);
          data[idx + 1] = Math.round(128 + dy * 124);
          data[idx + 2] = 128;
          data[idx + 3] = 255;
        }
      }

      ctx.putImageData(img, 0, 0);
      return c.toDataURL('image/png');
    }

    const pillMap = document.getElementById('lg-pill-map');
    const cardMap = document.getElementById('lg-card-map');
    if (pillMap) {
      const url = buildRoundedBevelMap(256, 72, 36, 22);
      pillMap.setAttribute('href', url);
      pillMap.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', url);
    }
    if (cardMap) {
      const url = buildRoundedBevelMap(256, 192, 26, 30);
      cardMap.setAttribute('href', url);
      cardMap.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', url);
    }
  }

  /* =========================================================================
     INIT
     ========================================================================= */
  document.addEventListener('DOMContentLoaded', function () {
    initLiquidGlassOptics();
    initLiquidBackground();
    const player = initMusicPlayer();
    initPreloader(function () {
      player.start();
    });
    initCursorAndRibbon();
    initNavbar();
    initDiscordCard3D();
    initScrollRevealAndScores();
    initSkillsConstellation();
    initProjectCascade();
  });
})();
