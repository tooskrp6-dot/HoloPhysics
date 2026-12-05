
const $ = id => document.getElementById(id);
let paused = false;

$('pause').onclick = () => {
    paused = !paused;
    $('pause').textContent = paused ? 'Продолжить' : 'Пауза';
};

$('start').onclick = () => {

    if (!isSecureContext) {
        $('status').textContent = 'Откройте страницу по HTTPS.';
        return;
    }

    if (!window.AFRAME || 
        (!AFRAME.systems?.arjs && !AFRAME.components?.arjs)) {
        $('status').textContent =
            'Не удалось загрузить AR-библиотеки. Проверьте интернет.';
        return;
    }

    $('start').disabled = true;
    $('status').textContent = 'Разрешите доступ к камере…';

    const T = AFRAME.THREE;

    AFRAME.registerComponent('physics-model', {

        init() {
            this.group = new T.Group();
            this.el.setObject3D('physics', this.group);
            this.t = 0;
            this.mode = '';
        },

        tick(time, dt) {

            const mode = $('model').value;

            if (mode !== this.mode) {

                while (this.group.children.length) {
                    const o = this.group.children[0];
                    this.group.remove(o);

                    o.traverse(x => {
                        x.geometry?.dispose();
                        x.material?.dispose();
                    });
                }

                this.mode = mode;
                this.lines = [];

                const line = (color, points) => {
                    const g = new T.BufferGeometry()
                        .setFromPoints(points);

                    const l = new T.Line(
                        g,
                        new T.LineBasicMaterial({ color })
                    );

                    this.group.add(l);
                    return l;
                };

                if (mode === 'mag') {

                    for (const [x, c] of [
                        [-0.23, 0x3377ff],
                        [0.23, 0xff5555]
                    ]) {

                        const m = new T.Mesh(
                            new T.BoxGeometry(0.46, 0.22, 0.22),
                            new T.MeshBasicMaterial({ color: c })
                        );

                        m.position.set(x, 0.45, 0);
                        this.group.add(m);
                    }

                    for (let j = 0; j < 8; j++) {

                        const a = j * Math.PI / 4;

                        for (const R of [0.55, 0.85, 1.15]) {

                            const pts = [];

                            for (let i = 0; i <= 100; i++) {

                                const q = 0.18 +
                                    (Math.PI - 0.36) * i / 100;

                                const r = R * Math.sin(q) ** 2;

                                pts.push(new T.Vector3(
                                    r * Math.cos(q),
                                    0.45 + r * Math.sin(q) * Math.cos(a),
                                    r * Math.sin(q) * Math.sin(a)
                                ));
                            }

                            line(0x48d9ca, pts);
                        }
                    }

                } else {

                    const colors = mode === 'em'
                        ? [0x48d9ca, 0xffae55]
                        : [0x48d9ca];

                    for (const c of colors) {
                        this.lines.push(
                            line(c, Array.from(
                                { length: 121 },
                                () => new T.Vector3()
                            ))
                        );
                    }

                    line(0xaaaaaa, [
                        new T.Vector3(-1, 0.55, 0),
                        new T.Vector3(1, 0.55, 0)
                    ]);
                }
            }

            if (!paused) {
                this.t += Math.min(dt || 0, 50) / 1000;
            }

            this.lines.forEach((l, j) => {

                const p = l.geometry.attributes.position;

                for (let i = 0; i < 121; i++) {

                    const x = -1 + 2 * i / 120;

                    const v = 0.28 * Math.sin(
                        2 * Math.PI * x - this.t * 3
                    );

                    p.setXYZ(
                        i,
                        x,
                        0.55 + (j === 0 ? v : 0),
                        j === 1 ? v : 0
                    );
                }

                p.needsUpdate = true;
                l.frustumCulled = false;
            });
        }
    });

    const scene = document.createElement('a-scene');

    scene.setAttribute('embedded', '');

    scene.setAttribute(
        'arjs',
        'sourceType: webcam; debugUIEnabled: false;'
    );

    scene.setAttribute('vr-mode-ui', 'enabled: false');

    scene.setAttribute(
        'renderer',
        'alpha: true; antialias: true'
    );

    const marker = document.createElement('a-marker');

    marker.setAttribute('preset', 'hiro');
    marker.setAttribute('physics-model', '');

    marker.addEventListener('markerFound', () => {
        $('status').textContent = 'Маркер найден';
    });

    marker.addEventListener('markerLost', () => {
        $('status').textContent = 'Наведите камеру на маркер';
    });

    scene.append(marker);

    const camera = document.createElement('a-entity');
    camera.setAttribute('camera', '');
    scene.append(camera);

    window.addEventListener('camera-error', () => {
        $('status').textContent =
            'Ошибка камеры. Проверьте разрешения и перезагрузите страницу.';
    });

    window.addEventListener('camera-init', () => {
        $('status').textContent = 'Наведите камеру на маркер';
    });

    document.body.append(scene);
};
