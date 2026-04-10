// Visualization functions for different qubit systems

let blochSphereScene, blochSphereCamera, blochSphereRenderer, blochSphereControls;
let twoQubitChart = null;
let threeQubitChart = null;
let threeQubitScene, threeQubitCamera, threeQubitRenderer, threeQubitControls;

// 1 Qubit - Bloch Sphere (Neon Grid + Axes)
function initBlochSphere(container) {
    const width = container.clientWidth;
    const height = container.clientHeight;

    blochSphereScene = new THREE.Scene();
    blochSphereScene.background = new THREE.Color(0x06060a);

    blochSphereCamera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    blochSphereCamera.position.set(2.5, 2, 2.5);

    blochSphereRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    blochSphereRenderer.setSize(width, height);
    blochSphereRenderer.setPixelRatio(window.devicePixelRatio);
    container.innerHTML = '';
    container.appendChild(blochSphereRenderer.domElement);

    blochSphereControls = new THREE.OrbitControls(blochSphereCamera, blochSphereRenderer.domElement);
    blochSphereControls.enableDamping = true;
    blochSphereControls.autoRotate = true;
    blochSphereControls.autoRotateSpeed = 0.5;

    // Ambient light
    blochSphereScene.add(new THREE.AmbientLight(0xffffff, 0.4));

    // Neon Grid Sphere
    const sphereGeometry = new THREE.SphereGeometry(1, 32, 32);
    const wireframeMaterial = new THREE.MeshBasicMaterial({
        color: 0x06b6d4, // Cyan neon
        wireframe: true,
        transparent: true,
        opacity: 0.15
    });
    const sphereMesh = new THREE.Mesh(sphereGeometry, wireframeMaterial);
    blochSphereScene.add(sphereMesh);

    // Subtle glass core
    const coreMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transmission: 0.95,
        opacity: 0.05,
        transparent: true
    });
    blochSphereScene.add(new THREE.Mesh(sphereGeometry, coreMaterial));

    // X, Y, Z Axes
    const axes = [
        { dir: new THREE.Vector3(1, 0, 0), color: 0x06b6d4, label: 'X' },
        { dir: new THREE.Vector3(0, 1, 0), color: 0x8b5cf6, label: 'Z' }, // Z is top in Bloch
        { dir: new THREE.Vector3(0, 0, 1), color: 0xec4899, label: 'Y' }
    ];

    axes.forEach(a => {
        const lineG = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            a.dir.clone().multiplyScalar(1.2)
        ]);
        const lineM = new THREE.LineBasicMaterial({ color: a.color, linewidth: 2 });
        blochSphereScene.add(new THREE.Line(lineG, lineM));

        const sprite = createTextSprite(a.label);
        sprite.position.copy(a.dir).multiplyScalar(1.4);
        sprite.scale.set(0.4, 0.2, 1);
        blochSphereScene.add(sprite);
    });

    const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), 1, 0xec4899, 0.15, 0.08);
    blochSphereScene.add(arrow);
    blochSphereScene.userData.arrow = arrow;

    animateBlochSphere();
}

function animateBlochSphere() {
    requestAnimationFrame(animateBlochSphere);
    if (blochSphereControls) blochSphereControls.update();
    if (blochSphereRenderer && blochSphereScene && blochSphereCamera) {
        blochSphereRenderer.render(blochSphereScene, blochSphereCamera);
    }
}

function updateBlochSphere(state) {
    if (!blochSphereScene) return;
    const coords = state.getBlochCoordinates();
    if (!coords) return;

    if (blochSphereScene.userData.arrow) blochSphereScene.remove(blochSphereScene.userData.arrow);
    if (blochSphereScene.userData.point) blochSphereScene.remove(blochSphereScene.userData.point);

    const dir = new THREE.Vector3(coords.x, coords.z, coords.y);
    const arrow = new THREE.ArrowHelper(dir.clone().normalize(), new THREE.Vector3(0, 0, 0), 1, 0xec4899, 0.15, 0.08);
    blochSphereScene.add(arrow);
    blochSphereScene.userData.arrow = arrow;

    const point = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 32, 32), // Smaller point
        new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xec4899, emissiveIntensity: 3 })
    );
    point.position.copy(dir);
    blochSphereScene.add(point);
    blochSphereScene.userData.point = point;
}

// 2 Qubit - Pro Charts
function initTwoQubitVisualization(container) {
    const canvas = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(canvas);

    twoQubitChart = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
            labels: ['|00⟩', '|01⟩', '|10⟩', '|11⟩'],
            datasets: [{
                label: 'Probability',
                data: [0.25, 0.25, 0.25, 0.25],
                backgroundColor: ['#8b5cf6', '#ec4899', '#06b6d4', '#ffffff'],
                borderRadius: 8,
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, max: 1, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } },
                x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { weight: 'bold' } } }
            }
        }
    });
}

function updateTwoQubitVisualization(state) {
    if (!twoQubitChart) return;
    twoQubitChart.data.labels = getStateLabels(2);
    twoQubitChart.data.datasets[0].data = state.getProbabilities();
    twoQubitChart.update();
}

// 3 Qubit - Polytope (Neon Refactor)
function initThreeQubitVisualization(container) {
    const width = container.clientWidth;
    const height = container.clientHeight;

    threeQubitScene = new THREE.Scene();
    threeQubitScene.background = new THREE.Color(0x06060a);

    threeQubitCamera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    threeQubitCamera.position.set(5, 5, 5);

    threeQubitRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    threeQubitRenderer.setSize(width, height);
    threeQubitRenderer.setPixelRatio(window.devicePixelRatio);
    container.innerHTML = '';
    container.appendChild(threeQubitRenderer.domElement);

    threeQubitControls = new THREE.OrbitControls(threeQubitCamera, threeQubitRenderer.domElement);
    threeQubitControls.enableDamping = true;
    threeQubitControls.autoRotate = true;
    threeQubitControls.autoRotateSpeed = 0.2;

    threeQubitScene.add(new THREE.AmbientLight(0xffffff, 0.4));

    // X, Y, Z Axes
    const axes = [
        { dir: new THREE.Vector3(3, 0, 0), color: 0x06b6d4, label: 'X' },
        { dir: new THREE.Vector3(0, 3, 0), color: 0x8b5cf6, label: 'Z' }, // Consistent with Bloch
        { dir: new THREE.Vector3(0, 0, 3), color: 0xec4899, label: 'Y' }
    ];

    axes.forEach(a => {
        const lineG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), a.dir]);
        const lineM = new THREE.LineBasicMaterial({ color: a.color, linewidth: 2, transparent: true, opacity: 0.5 });
        threeQubitScene.add(new THREE.Line(lineG, lineM));

        const sprite = createTextSprite(a.label);
        sprite.position.copy(a.dir).multiplyScalar(1.1);
        sprite.scale.set(0.4, 0.2, 1);
        threeQubitScene.add(sprite);
    });

    const vertices = [
        new THREE.Vector3(0, 2, 0), new THREE.Vector3(1.5, 0, 0), new THREE.Vector3(-0.75, 0, 1.3), new THREE.Vector3(-0.75, 0, -1.3),
        new THREE.Vector3(0, -2, 0), new THREE.Vector3(0, 0, 1.5), new THREE.Vector3(1.3, 0, -0.75), new THREE.Vector3(-1.3, 0, -0.75)
    ];
    threeQubitScene.userData.vertices = vertices;
    threeQubitScene.userData.spheres = [];
    threeQubitScene.userData.labelSprites = [];

    // Neon Edges (Glow Effect)
    const eMaterial = new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.8 });
    const eGlowMaterial = new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.2, linewidth: 3 });
    [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1], [4, 5], [4, 6], [4, 7], [1, 5], [2, 6], [3, 7], [5, 6], [6, 7], [7, 5]].forEach(e => {
        const g = new THREE.BufferGeometry().setFromPoints([vertices[e[0]], vertices[e[1]]]);
        threeQubitScene.add(new THREE.Line(g, eMaterial));
        threeQubitScene.add(new THREE.Line(g, eGlowMaterial)); // Outer glow line
    });

    const labels = ['|000⟩', '|001⟩', '|010⟩', '|011⟩', '|100⟩', '|101⟩', '|110⟩', '|111⟩'];
    vertices.forEach((v, i) => {
        const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 32, 32),
            new THREE.MeshStandardMaterial({
                color: 0xec4899,
                emissive: 0xec4899,
                emissiveIntensity: 0.5
            })
        );
        sphere.position.copy(v);
        threeQubitScene.add(sphere);
        threeQubitScene.userData.spheres.push(sphere);

        const sprite = createTextSprite(labels[i]);
        sprite.position.copy(v).add(v.clone().normalize().multiplyScalar(0.4));
        sprite.scale.set(0.4, 0.2, 1);
        threeQubitScene.add(sprite);
        threeQubitScene.userData.labelSprites.push(sprite);
    });

    animateThreeQubit();
}

function createTextSprite(text) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 128; canvas.height = 64;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px Outfit'; ctx.textAlign = 'center'; ctx.fillText(text, 64, 40);
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0.8 }));
}

function updateThreeQubitVisualization(state) {
    if (!threeQubitScene) return;
    const probs = state.getProbabilities();
    threeQubitScene.userData.spheres.forEach((s, i) => {
        const p = probs[i];
        const scale = 0.3 + p * 1.2; // Smaller base and multiplier
        s.scale.set(scale, scale, scale);
        s.material.emissive.setHex(0xec4899);
        s.material.emissiveIntensity = p * 10;
    });
    updateThreeQubitChart(state);
}

function animateThreeQubit() {
    requestAnimationFrame(animateThreeQubit);
    if (threeQubitControls) threeQubitControls.update();
    if (threeQubitRenderer) threeQubitRenderer.render(threeQubitScene, threeQubitCamera);
}

// 3 Qubit - Chart
function initThreeQubitChart(container) {
    const canvas = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(canvas);
    threeQubitChart = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: { labels: getStateLabels(3), datasets: [{ label: 'Probability', data: new Array(8).fill(0.125), backgroundColor: '#06b6d4', borderRadius: 6 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 1, grid: { color: 'rgba(255,255,255,0.05)' } }, x: { grid: { display: false } } } }
    });
}

function updateThreeQubitChart(state) {
    if (!threeQubitChart) return;
    threeQubitChart.data.datasets[0].data = state.getProbabilities();
    threeQubitChart.update();
}

window.addEventListener('resize', () => {
    [blochSphereRenderer, threeQubitRenderer].forEach(r => {
        if (r) {
            const c = r.domElement.parentElement;
            if (c) {
                const cam = r === blochSphereRenderer ? blochSphereCamera : threeQubitCamera;
                cam.aspect = c.clientWidth / c.clientHeight;
                cam.updateProjectionMatrix();
                r.setSize(c.clientWidth, c.clientHeight);
            }
        }
    });
    if (twoQubitChart) twoQubitChart.resize();
    if (threeQubitChart) threeQubitChart.resize();
});
