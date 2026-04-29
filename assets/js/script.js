(() => {
    'use strict';

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.matchMedia('(max-width: 900px)').matches;

    document.getElementById('year').textContent = new Date().getFullYear();

    /* ================= 3D BACKGROUND (Three.js) ================= */
    function initBackground3D() {
        if (prefersReduced || typeof THREE === 'undefined') return;

        const canvas = document.getElementById('bg-canvas');
        if (!canvas) return;

        const renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance'
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.z = 18;

        // particles
        const particleCount = isMobile ? 240 : 520;
        const positions = new Float32Array(particleCount * 3);
        const speeds = new Float32Array(particleCount);
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3]     = (Math.random() - 0.5) * 50;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 35;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
            speeds[i] = Math.random() * 0.6 + 0.2;
        }

        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const sprite = makeCircleTexture();
        const mat = new THREE.PointsMaterial({
            size: 0.18,
            map: sprite,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            color: new THREE.Color('#229BD3'),
            opacity: 0.85
        });
        const points = new THREE.Points(geom, mat);
        scene.add(points);

        // gradient sphere wireframe
        const sphereGeom = new THREE.IcosahedronGeometry(4.2, 1);
        const sphereMat = new THREE.MeshBasicMaterial({
            color: 0x758BFD,
            wireframe: true,
            transparent: true,
            opacity: 0.18
        });
        const sphere = new THREE.Mesh(sphereGeom, sphereMat);
        sphere.position.set(7, 2, -4);
        scene.add(sphere);

        const sphere2 = new THREE.Mesh(
            new THREE.IcosahedronGeometry(2.8, 1),
            new THREE.MeshBasicMaterial({ color: 0x00D4A4, wireframe: true, transparent: true, opacity: 0.16 })
        );
        sphere2.position.set(-9, -3, -2);
        scene.add(sphere2);

        const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
        window.addEventListener('mousemove', (e) => {
            mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
            mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
        });

        let scrollY = 0;
        window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

        const clock = new THREE.Clock();
        function animate() {
            const t = clock.getElapsedTime();

            mouse.x += (mouse.tx - mouse.x) * 0.06;
            mouse.y += (mouse.ty - mouse.y) * 0.06;

            const pos = geom.attributes.position.array;
            for (let i = 0; i < particleCount; i++) {
                pos[i * 3 + 1] += Math.sin(t * 0.4 + i) * 0.0015 * speeds[i];
                pos[i * 3]     += Math.cos(t * 0.3 + i) * 0.0015 * speeds[i];
            }
            geom.attributes.position.needsUpdate = true;

            points.rotation.y = t * 0.04 + mouse.x * 0.15;
            points.rotation.x = mouse.y * 0.12 - scrollY * 0.0006;

            sphere.rotation.x = t * 0.12;
            sphere.rotation.y = t * 0.18;
            sphere.position.y = 2 + Math.sin(t * 0.6) * 0.6;

            sphere2.rotation.x = t * -0.15;
            sphere2.rotation.y = t * 0.22;
            sphere2.position.x = -9 + Math.cos(t * 0.5) * 0.8;

            camera.position.x += (mouse.x * 1.5 - camera.position.x) * 0.04;
            camera.position.y += (-mouse.y * 1.0 - camera.position.y) * 0.04;
            camera.lookAt(0, 0, 0);

            renderer.render(scene, camera);
            requestAnimationFrame(animate);
        }
        animate();

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    function makeCircleTexture() {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
        const tex = new THREE.CanvasTexture(c);
        tex.needsUpdate = true;
        return tex;
    }

    /* ================= HEADER SCROLL EFFECT ================= */
    function initHeader() {
        const header = document.getElementById('site-header');
        const toggle = header.querySelector('.nav-toggle');
        const nav = header.querySelector('.nav-links');

        const onScroll = () => {
            header.classList.toggle('scrolled', window.scrollY > 30);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        toggle?.addEventListener('click', () => {
            const open = nav.classList.toggle('open');
            toggle.setAttribute('aria-expanded', String(open));
        });

        nav?.querySelectorAll('a').forEach(a => {
            a.addEventListener('click', () => {
                nav.classList.remove('open');
                toggle?.setAttribute('aria-expanded', 'false');
            });
        });
    }

    /* ================= CURSOR GLOW ================= */
    function initCursor() {
        if (isMobile || prefersReduced) return;
        const glow = document.querySelector('.cursor-glow');
        if (!glow) return;

        let tx = 0, ty = 0, x = 0, y = 0;
        window.addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; });

        const tick = () => {
            x += (tx - x) * 0.12;
            y += (ty - y) * 0.12;
            glow.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
            requestAnimationFrame(tick);
        };
        tick();
    }

    /* ================= MAGNETIC BUTTONS ================= */
    function initMagnetic() {
        if (isMobile || prefersReduced) return;
        document.querySelectorAll('.btn-magnetic').forEach(btn => {
            btn.addEventListener('mousemove', (e) => {
                const r = btn.getBoundingClientRect();
                const mx = e.clientX - r.left - r.width / 2;
                const my = e.clientY - r.top - r.height / 2;
                btn.style.transform = `translate(${mx * 0.18}px, ${my * 0.28}px)`;
            });
            btn.addEventListener('mouseleave', () => {
                btn.style.transform = '';
            });
        });
    }

    /* ================= TILT (VanillaTilt) ================= */
    function initTilt() {
        if (isMobile || prefersReduced || typeof VanillaTilt === 'undefined') return;
        VanillaTilt.init(document.querySelectorAll('[data-tilt]'), {
            max: 8,
            speed: 600,
            glare: true,
            'max-glare': 0.18,
            scale: 1.02
        });
    }

    /* ================= GSAP SCROLL ANIMATIONS ================= */
    function initScrollAnimations() {
        if (typeof gsap === 'undefined') return;
        gsap.registerPlugin(ScrollTrigger);

        // Hero title — letter-line reveal
        if (!prefersReduced) {
            gsap.to('.hero-title .word', {
                y: 0,
                opacity: 1,
                duration: 1,
                ease: 'expo.out',
                stagger: 0.12,
                delay: 0.15
            });
        } else {
            gsap.set('.hero-title .word', { y: 0, opacity: 1 });
        }

        // .reveal elements (hero only — chained after title)
        gsap.utils.toArray('.hero .reveal').forEach((el, i) => {
            gsap.to(el, {
                opacity: 1,
                y: 0,
                duration: 0.9,
                ease: 'expo.out',
                delay: 0.6 + i * 0.1
            });
        });

        // Generic scroll reveal: stat cards, service cards, partners, contact
        const onEnter = (selector, opts = {}) => {
            gsap.utils.toArray(selector).forEach((el, i) => {
                gsap.from(el, {
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 88%',
                        toggleActions: 'play none none none'
                    },
                    opacity: 0,
                    y: opts.y ?? 50,
                    rotateX: opts.rotateX ?? 0,
                    duration: opts.duration ?? 0.9,
                    ease: 'expo.out',
                    delay: (i % (opts.stagger || 1)) * 0.1
                });
            });
        };

        onEnter('.stat-card', { y: 40, stagger: 4, rotateX: 12 });
        onEnter('.service-card', { y: 50, stagger: 3, rotateX: 8 });
        onEnter('.partner-pill', { y: 30, stagger: 6 });

        // Chat demo — text side fade-in + sequential message appearance
        const chatSection = document.querySelector('.chat-demo');
        if (chatSection) {
            gsap.set('.chat-platforms, .platform-pill, .chat-platforms-caption', { clearProps: 'all' });

            gsap.from('.chat-demo-text > *', {
                scrollTrigger: { trigger: chatSection, start: 'top 80%' },
                opacity: 0,
                x: -40,
                duration: 0.8,
                ease: 'expo.out',
                stagger: 0.1
            });
            gsap.from('.chat-mock-stage', {
                scrollTrigger: { trigger: chatSection, start: 'top 80%' },
                opacity: 0,
                x: 40,
                duration: 0.9,
                ease: 'expo.out'
            });

            const animateMessages = (mockEl) => {
                if (!mockEl) return;
                const messages = mockEl.querySelectorAll('.msg');
                gsap.set(messages, { opacity: 0, y: 14, scale: 0.96 });
                gsap.to(messages, {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    duration: 0.45,
                    ease: 'back.out(1.6)',
                    stagger: 0.5
                });
            };

            const initialActive = document.querySelector('.chat-mock.active');
            ScrollTrigger.create({
                trigger: '.chat-mock-stage',
                start: 'top 75%',
                once: true,
                onEnter: () => animateMessages(initialActive)
            });

            // Tab switching
            const pills = document.querySelectorAll('.platform-pill');
            const mocks = document.querySelectorAll('.chat-mock');

            pills.forEach(pill => {
                pill.addEventListener('click', () => {
                    const target = pill.dataset.mock;
                    if (pill.classList.contains('active')) return;

                    pills.forEach(p => {
                        p.classList.toggle('active', p === pill);
                        p.setAttribute('aria-selected', p === pill ? 'true' : 'false');
                    });

                    mocks.forEach(m => {
                        m.classList.toggle('active', m.dataset.variant === target);
                    });

                    const newActive = document.querySelector(`.chat-mock[data-variant="${target}"]`);
                    setTimeout(() => animateMessages(newActive), 250);

                    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
                });
            });
        }

        // Section headings
        gsap.utils.toArray('.section-head').forEach(head => {
            gsap.from(head.children, {
                scrollTrigger: { trigger: head, start: 'top 85%' },
                opacity: 0,
                y: 30,
                duration: 0.8,
                ease: 'expo.out',
                stagger: 0.12
            });
        });

        // Differential rows: text + image side reveal
        gsap.utils.toArray('.diff-row').forEach(row => {
            const text = row.querySelector('.diff-text');
            const img = row.querySelector('.diff-img');
            const reverse = row.classList.contains('reverse');

            gsap.from(text, {
                scrollTrigger: { trigger: row, start: 'top 80%' },
                opacity: 0,
                x: reverse ? 60 : -60,
                duration: 1,
                ease: 'expo.out'
            });
            gsap.from(img, {
                scrollTrigger: { trigger: row, start: 'top 80%' },
                opacity: 0,
                x: reverse ? -60 : 60,
                duration: 1,
                ease: 'expo.out',
                delay: 0.1
            });
        });

        // Parallax for diff images and contact visual
        gsap.utils.toArray('[data-parallax]').forEach(el => {
            const speed = parseFloat(el.dataset.parallax) || 0.15;
            gsap.to(el, {
                yPercent: -speed * 100,
                ease: 'none',
                scrollTrigger: {
                    trigger: el,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true
                }
            });
        });

        // Contact form & visual
        gsap.from('.contact-form, .contact-visual', {
            scrollTrigger: { trigger: '.contact', start: 'top 75%' },
            opacity: 0,
            y: 40,
            duration: 1,
            ease: 'expo.out',
            stagger: 0.15
        });

        // Footer reveal
        gsap.from('.site-footer .footer-inner > *', {
            scrollTrigger: { trigger: '.site-footer', start: 'top 85%' },
            opacity: 0,
            y: 24,
            duration: 0.7,
            ease: 'expo.out',
            stagger: 0.1
        });

        // Counter animation
        gsap.utils.toArray('.counter').forEach(el => {
            const target = parseFloat(el.dataset.target) || 0;
            const suffix = el.dataset.suffix || '';
            const obj = { v: 0 };
            gsap.to(obj, {
                v: target,
                duration: 2,
                ease: 'power2.out',
                scrollTrigger: { trigger: el, start: 'top 85%' },
                onUpdate: () => {
                    const val = obj.v >= 1000
                        ? Math.round(obj.v).toLocaleString('pt-BR')
                        : Math.round(obj.v);
                    el.textContent = val + suffix;
                }
            });
        });
    }

    /* ================= FORM ================= */
    function initForm() {
        const form = document.getElementById('contact-form');
        if (!form) return;
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = form.querySelector('button[type="submit"] span');
            const original = btn.textContent;
            btn.textContent = 'Enviando...';
            setTimeout(() => {
                btn.textContent = 'Mensagem enviada!';
                form.reset();
                setTimeout(() => { btn.textContent = original; }, 2200);
            }, 800);
        });
    }

    /* ================= INIT ================= */
    document.addEventListener('DOMContentLoaded', () => {
        initHeader();
        initCursor();
        initMagnetic();
        initBackground3D();
        initTilt();
        initScrollAnimations();
        initForm();
    });
})();
