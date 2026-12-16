// Начална страница за гости: вестникът с името на посетителя (WebGL 2, без библиотеки) и пробата на правилото
// за сроковете. Името се рисува само в браузъра и не се изпраща никъде.
// Ползва prefersReducedMotion() от site.js.

(function () {
    var box = document.querySelector('[data-paper]');
    if (!box) {
        return;
    }

    var texts = JSON.parse(box.dataset.paper);
    var input = document.getElementById('paper-name');
    var W = 1024, H = 1360, M = 60;
    var page = document.createElement('canvas');
    page.width = W;
    page.height = H;
    var ink = page.getContext('2d');
    var SERIF = '"Playfair Display", Georgia, serif', SANS = 'Manrope, "Segoe UI", sans-serif';

    // ------------------------------------------------------------ първа страница (рисува се като текстура)
    function wrap(text, width) {
        var lines = [], line = '';
        text.split(/\s+/).forEach(function (word) {
            var next = line ? line + ' ' + word : word;
            if (line && ink.measureText(next).width > width) {
                lines.push(line);
                line = word;
            } else {
                line = next;
            }
        });
        lines.push(line);
        return lines;
    }

    function rule(y, weight) {
        ink.fillRect(M, y, W - 2 * M, weight);
    }

    function article(item, x, y, width) {
        ink.font = '800 36px ' + SERIF;
        wrap(item[0], width).forEach(function (line) { ink.fillText(line, x, y += 38); });
        ink.font = '500 23px ' + SANS;
        wrap(item[1], width).forEach(function (line) { ink.fillText(line, x, y += 33); });
        return y;
    }

    // Илюстрацията: първата буква от името, отпечатана с растерни точки в два цвята, като на вестникарска машина.
    function halftone(letter, x, y, size) {
        var cells = 46, step = size / cells;
        var mask = document.createElement('canvas');
        mask.width = mask.height = cells;
        var m = mask.getContext('2d', { willReadFrequently: true });
        m.font = 'italic 900 ' + cells * 0.82 + 'px ' + SERIF;
        m.textAlign = 'center';
        m.textBaseline = 'alphabetic';
        m.fillText(letter, cells / 2, cells * 0.78);
        var alpha = m.getImageData(0, 0, cells, cells).data;

        function dots(color, shade) {
            ink.fillStyle = color;
            ink.beginPath();
            for (var j = 0; j < cells; j++) {
                for (var i = 0; i < cells; i++) {
                    var r = shade(i, j, alpha[(j * cells + i) * 4 + 3] / 255) * step * 0.72;
                    if (r > 0.6) {
                        var cx = x + (i + (j % 2 ? 0.75 : 0.25)) * step, cy = y + (j + 0.5) * step;
                        ink.moveTo(cx + r, cy);
                        ink.arc(cx, cy, r, 0, 7);
                    }
                }
            }
            ink.fill();
        }

        ink.globalCompositeOperation = 'multiply';
        dots('#d9381e', function (i, j) {
            var d = Math.hypot(i - cells * 0.58, j - cells * 0.44) / (cells * 0.4);
            return d < 1 ? 0.95 - d * 0.45 : 0;
        });
        dots('#141414', function (i, j, a) { return Math.max(a * 0.98, 0.12 + 0.3 * j / cells); });
        ink.globalCompositeOperation = 'source-over';
    }

    function drawPage() {
        var name = input.value.trim();
        var headline = name ? texts.headline.replace('{0}', name) : texts.empty;
        ink.textAlign = 'left';
        ink.fillStyle = '#f4f3ee';
        ink.fillRect(0, 0, W, H);
        ink.fillStyle = '#141414';

        ink.font = '600 22px ' + SANS;
        ink.fillText(texts.date, M, 62);
        ink.textAlign = 'right';
        ink.fillText(texts.issue, W - M, 62);
        ink.textAlign = 'center';
        ink.font = 'italic 900 150px ' + SERIF;
        ink.fillText('Praktikum', W / 2, 206);
        ink.textAlign = 'left';
        rule(246, 5);
        rule(256, 2);

        // Заглавието се свива, докато се събере на три реда: имената са с различна дължина.
        var size = 136, lines;
        do {
            size -= 6;
            ink.font = '800 ' + size + 'px ' + SERIF;
            lines = wrap(headline, W - 2 * M);
        } while (size > 40 && (lines.length > 3 || lines.some(function (l) { return ink.measureText(l).width > W - 2 * M; })));
        var y = 270;
        lines.forEach(function (line) { ink.fillText(line, M, y += size * 1.02); });
        y += size * 0.36;
        rule(y, 2);
        y += 30;

        var half = (W - 2 * M - 40) / 2, right = M + half + 40;
        halftone((name || 'P').charAt(0).toUpperCase(), M, y, half);
        ink.fillStyle = '#141414';
        var end = article(texts.articles[0], right, y - 8, half);
        article(texts.articles[1], right, end + 24, half);
        article(texts.articles[2], M, y + half + 20, half);
        article(texts.articles[3], right, Math.max(y + half + 20, end + 190), half);
        box.firstElementChild.setAttribute('aria-label', headline);
    }

    // ------------------------------------------------------------ листът в 3D
    var VERTEX = [
        '#version 300 es',
        'in vec2 p; uniform float U, D, A, T, C, S; uniform vec2 P, R; out vec2 uv; out vec3 n, q;',
        // Над линията U листът е разгънат; под нея е навит към зрителя на руло, което се стеснява навътре.
        'vec3 bend(vec2 a) {',
        '  float y = a.y, z = 0.0, over = a.y - U;',
        '  if (over > 0.0) { float t = over / 0.06, r = 0.06 * (1.0 - 0.012 * t); y = U + r * sin(t); z = 0.06 - r * cos(t); }',
        '  z += 0.035 * sin(a.y * 3.1) - 0.03 * cos(a.x * 5.0);',
        '  float d = distance(a, P);',
        '  z += -D * exp(-d * d * 12.0) + A * sin(d * 24.0 - T * 11.0) * exp(-d * 2.6);',
        '  return vec3(a.x, 0.5 - y, z);',
        '}',
        'vec3 turn(vec3 v) {',
        '  float a = R.x, b = R.y, c = -0.035;',
        '  v.xy = mat2(cos(c), sin(c), -sin(c), cos(c)) * v.xy;',
        '  v.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * v.yz;',
        '  v.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * v.xz;',
        '  return v;',
        '}',
        'void main() {',
        '  vec3 v = bend(p), e = bend(p + vec2(0.004, 0)) - v, f = bend(p + vec2(0, 0.004)) - v;',
        '  n = turn(normalize(cross(f, e)));',
        '  if (S > 0.5) v = vec3(v.xy + vec2(0.035, -0.04), -0.12);',
        '  q = turn(v); uv = vec2(p.x / 0.753 + 0.5, p.y);',
        '  float w = 2.6 - q.z; gl_Position = vec4(q.x * 4.3 / C, q.y * 4.3, -q.z * 0.3 * w, w);',
        '}'
    ].join('\n');
    var FRAGMENT = [
        '#version 300 es',
        'precision highp float; in vec2 uv; in vec3 n, q; uniform float S, U; uniform vec3 K; uniform sampler2D tex; out vec4 o;',
        'void main() {',
        '  if (S > 0.5) { o = vec4(K, 1) * 0.2; return; }',
        '  vec3 m = normalize(n); bool front = dot(m, vec3(0, 0, 2.6) - q) > 0.0; if (!front) m = -m;',
        '  float light = mix(0.6, 1.06, max(dot(m, normalize(vec3(-0.45, 0.55, 0.9))), 0.0));',
        '  vec3 c = front ? texture(tex, uv).rgb * (1.0 - 0.22 * smoothstep(0.1, 0.0, U - uv.y)) : vec3(0.93, 0.925, 0.9);',
        '  o = vec4(min(c * light, 1.0), 1);',
        '}'
    ].join('\n');

    function startPaper(canvas) {
        var gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
        if (!gl) {
            return null;
        }
        var program = gl.createProgram();
        [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(function (part) {
            var shader = gl.createShader(part[0]);
            gl.shaderSource(shader, part[1]);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        });
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            return null;
        }
        gl.useProgram(program);

        var cols = 44, rows = 220, points = [], faces = [];
        for (var j = 0; j <= rows; j++) {
            for (var i = 0; i <= cols; i++) {
                points.push((i / cols - 0.5) * 0.753, j / rows);
                if (i < cols && j < rows) {
                    var k = j * (cols + 1) + i;
                    faces.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
                }
            }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(gl.getAttribLocation(program, 'p'));
        gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        var sharp = gl.getExtension('EXT_texture_filter_anisotropic');
        if (sharp) {
            gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        }
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        var at = {};
        ['U', 'D', 'A', 'T', 'C', 'S', 'P', 'R', 'K'].forEach(function (name) { at[name] = gl.getUniformLocation(program, name); });

        // Пружини: стойност, скорост, цел. Листът настига курсора, вместо да е залепен за него.
        var REST = [0.06, -0.24], LAID = 0.955;
        var tiltX = [REST[0], 0, REST[0]], tiltY = [REST[1], 0, REST[1]], dent = [0, 0, 0];
        var touch = [0, 0.5], wave = 0, unroll = prefersReducedMotion() ? 1 : 0, last = 0, frame = 0;

        function spring(s, dt) {
            s[1] += ((s[2] - s[0]) * 70 - s[1] * 11) * dt;
            s[0] += s[1] * dt;
            return Math.abs(s[2] - s[0]) + Math.abs(s[1]) > 0.0008;
        }

        function shadowColor() {
            return getComputedStyle(box).color.match(/[\d.]+/g).slice(0, 3).map(function (v) { return v / 255; });
        }

        function render(now) {
            var dt = Math.min((now - last) / 1000, 0.033);
            last = now;
            unroll = Math.min(unroll + dt / 1.5, 1);
            wave *= Math.exp(-dt * 2.4);
            var moving = [spring(tiltX, dt), spring(tiltY, dt), spring(dent, dt), unroll < 1, wave > 0.0004].some(Boolean);

            var scale = Math.min(window.devicePixelRatio || 1, 2);
            var w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
            gl.viewport(0, 0, w, h);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            var eased = unroll < 0.5 ? 4 * unroll * unroll * unroll : 1 - Math.pow(2 - 2 * unroll, 3) / 2;
            gl.uniform1f(at.U, 0.03 + (LAID - 0.03) * eased);
            gl.uniform1f(at.D, dent[0]);
            gl.uniform1f(at.A, wave);
            gl.uniform1f(at.T, now / 1000 % 1000);
            gl.uniform1f(at.C, w / h);
            gl.uniform2f(at.P, touch[0], touch[1]);
            gl.uniform2f(at.R, tiltX[0], tiltY[0]);
            gl.uniform3fv(at.K, shadowColor());
            gl.uniform1f(at.S, 1);
            gl.blendEquation(gl.MAX); // сянката е плоска: навитите слоеве не се натрупват
            gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.blendEquation(gl.FUNC_ADD);
            gl.uniform1f(at.S, 0);
            gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);

            frame = moving ? requestAnimationFrame(render) : 0; // в покой не се рисува нищо
        }

        function wake() {
            if (!frame) {
                last = performance.now();
                frame = requestAnimationFrame(render);
            }
        }

        function point(event) {
            var r = canvas.getBoundingClientRect();
            var x = ((event.clientX - r.left) / r.width * 2 - 1) * (r.width / r.height) * 2.6 / 4.3;
            var y = 0.5 + ((event.clientY - r.top) / r.height * 2 - 1) * 2.6 / 4.3;
            return [x, y, Math.abs(x) < 0.38 && y > 0 && y < 1];
        }

        var hero = box.closest('.front');
        hero.addEventListener('pointermove', function (event) {
            if (prefersReducedMotion()) {
                return;
            }
            var p = point(event);
            tiltY[2] = REST[1] + Math.max(-1, Math.min(1, p[0] / 1.2)) * 0.42;
            tiltX[2] = REST[0] + Math.max(-1, Math.min(1, (p[1] - 0.5) * 1.4)) * 0.24;
            dent[2] = p[2] ? 0.13 : 0;
            if (p[2]) {
                touch = p;
            }
            wake();
        }, { passive: true });
        hero.addEventListener('pointerleave', function () {
            tiltX[2] = REST[0];
            tiltY[2] = REST[1];
            dent[2] = 0;
            wake();
        });
        canvas.addEventListener('pointerdown', function (event) {
            if (!prefersReducedMotion()) {
                touch = point(event);
                wave = 0.045;
                wake();
            }
        });
        window.addEventListener('resize', wake);
        new MutationObserver(wake).observe(document.documentElement, { attributes: true }); // смяна на темата

        return function print() {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, page);
            gl.generateMipmap(gl.TEXTURE_2D);
            if (unroll === 1 && !prefersReducedMotion()) {
                touch = [0, 0.3];
                wave = Math.max(wave, 0.012);
            }
            wake();
        };
    }

    function flat() { // без WebGL 2 страницата се показва като обикновена картинка
        box.replaceChildren(page);
        page.setAttribute('role', 'img');
        box.classList.add('is-flat');
        drawPage();
    }

    box.closest('.front-side').hidden = false;
    var sample = 'Praktikum ' + texts.headline;
    var fonts = document.fonts ? Promise.all(['800 40px ' + SERIF, 'italic 900 40px ' + SERIF, '500 20px ' + SANS]
        .map(function (font) { return document.fonts.load(font, sample); })) : Promise.resolve();
    fonts.catch(function () { }).then(function () {
        var canvas = box.firstElementChild;
        var print = startPaper(canvas);
        if (!print) {
            flat();
            print = function () { };
        }
        canvas.addEventListener('webglcontextlost', function () {
            flat();
            print = function () { };
        });
        drawPage();
        print();
        input.addEventListener('input', function () {
            drawPage();
            print();
        });
    });
})();

// ------------------------------------------------------------ правилото за сроковете
(function () {
    var demo = document.querySelector('[data-deadline]');
    if (!demo) {
        return;
    }
    var texts = JSON.parse(demo.dataset.deadline);
    var slider = demo.querySelector('input');

    function update() {
        var day = Number(slider.value), n = Math.abs(day);
        var late = day > 0;
        var when = day === 0 ? texts.today
            : (n === 1 ? (late ? texts.after1 : texts.before1) : (late ? texts.after : texts.before).replace('{0}', n));
        demo.classList.toggle('is-late', late);
        demo.querySelector('.deadline-when').textContent = when;
        demo.querySelector('.deadline-points').textContent = late ? 80 : 100;
        demo.querySelector('.deadline-mark').textContent = late ? texts.late : texts.onTime;
        slider.setAttribute('aria-valuetext', when);
    }

    slider.addEventListener('input', update);
    update();
})();
