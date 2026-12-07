import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = (id) => document.getElementById(id);
const sceneHost = $("scene");
const loading = $("sceneLoading");
const amplitudeInput = $("amplitude");
const frequencyInput = $("frequency");
const wavelengthInput = $("wavelength");
const chartCanvas = $("waveChart");
const chartContext = chartCanvas.getContext("2d");

const state = {
  amplitude: 0.6,
  frequency: 1.5,
  wavelength: 4,
  waveType: "travel",
  playing: true,
  time: 0,
  lastFrame: 0
};

let scene, camera, renderer, controls, waveLine, particleObject, markerGroup;
const pointCount = 240;
const points = [];
const defaults = { amplitude: 0.6, frequency: 1.5, wavelength: 4 };

function initScene() {
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0b151e, 13, 29);

  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 5.1, 10.8);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  sceneHost.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 22;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.8;
  controls.update();

  scene.add(new THREE.AmbientLight(0x9ac7d4, 1.6));
  const keyLight = new THREE.PointLight(0x43d8ed, 30, 20);
  keyLight.position.set(1, 5, 4);
  scene.add(keyLight);

  const grid = new THREE.GridHelper(14, 28, 0x28515e, 0x1b3440);
  grid.position.y = -1.25;
  scene.add(grid);

  const axisGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-7, -1.24, 0), new THREE.Vector3(7, -1.24, 0)
  ]);
  scene.add(new THREE.Line(axisGeometry,
    new THREE.LineBasicMaterial({ color: 0x426c79, transparent: true, opacity: 0.7 })));

  for (let i = 0; i < pointCount; i++) points.push(new THREE.Vector3());
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  waveLine = new THREE.Line(geometry,
    new THREE.LineBasicMaterial({ color: 0x55e2ef }));
  scene.add(waveLine);

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position",
    new THREE.Float32BufferAttribute(new Float32Array(pointCount * 3), 3));
  particleObject = new THREE.Points(particleGeometry,
    new THREE.PointsMaterial({ color: 0x75f4ff, size: 0.055, transparent: true, opacity: 0.8 }));
  scene.add(particleObject);

  markerGroup = new THREE.Group();
  scene.add(markerGroup);

  resizeRenderer();
  loading.style.display = "none";
  updateWave(0);
  animate();
}

function waveY(x, t) {
  const omega = 2 * Math.PI * state.frequency;
  const k = 2 * Math.PI / state.wavelength;
  return state.waveType === "standing"
    ? state.amplitude * Math.sin(k * x) * Math.cos(omega * t)
    : state.amplitude * Math.sin(omega * t - k * x);
}

function rebuildStandingMarkers() {
  markerGroup.clear();
  if (state.waveType !== "standing") return;

  const lambda = state.wavelength;
  const addMarker = (x, color, radius, height) => {
    if (x < -7.001 || x > 7.001) return;
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 12),
      new THREE.MeshBasicMaterial({ color })
    );
    marker.position.set(x, height, 0);
    markerGroup.add(marker);
  };

  // Узлы: x = n·λ/2. Пучности: x = (2n+1)·λ/4.
  for (let n = -20; n <= 20; n++) {
    const nodeX = n * lambda / 2;
    const antinodeX = (2 * n + 1) * lambda / 4;
    addMarker(nodeX, 0xffc56b, 0.075, 0);
    addMarker(antinodeX, 0x7df0bd, 0.06, 0);
  }
}

function updateWave(t) {
  const positions = waveLine.geometry.attributes.position;
  const particlePositions = particleObject.geometry.attributes.position;

  for (let i = 0; i < pointCount; i++) {
    const x = -7 + (14 * i) / (pointCount - 1);
    const y = waveY(x, t);
    positions.setXYZ(i, x, y, 0);
    particlePositions.setXYZ(i, x, y, 0);
  }
  positions.needsUpdate = true;
  particlePositions.needsUpdate = true;
  waveLine.geometry.computeBoundingSphere();
  particleObject.geometry.computeBoundingSphere();
}

function animate(timestamp = 0) {
  requestAnimationFrame(animate);
  const delta = state.lastFrame ? Math.min((timestamp - state.lastFrame) / 1000, 0.05) : 0;
  state.lastFrame = timestamp;
  if (state.playing) state.time += delta;
  updateWave(state.time);
  controls.update();
  renderer.render(scene, camera);
  $("simTime").textContent = `${state.time.toFixed(2)} с`;
  drawChart();
}

function resizeRenderer() {
  if (!renderer) return;
  const width = Math.max(sceneHost.clientWidth, 1);
  const height = Math.max(sceneHost.clientHeight, 1);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  resizeChart();
}

function updateReadouts() {
  const A = state.amplitude, f = state.frequency, lambda = state.wavelength;
  const omega = 2 * Math.PI * f;
  const k = 2 * Math.PI / lambda;
  const velocity = f * lambda;
  const fmt = (value) => value.toFixed(2).replace(".", ",");
  $("ampOut").textContent = `${fmt(A)} м`;
  $("freqOut").textContent = `${fmt(f)} Гц`;
  $("waveOut").textContent = `${fmt(lambda)} м`;
  $("velocity").innerHTML = `${fmt(velocity)} <small>м/с</small>`;
  $("period").innerHTML = `${fmt(1 / f)} <small>с</small>`;
  $("omega").innerHTML = `${fmt(omega)} <small>рад/с</small>`;
  $("kValue").innerHTML = `${fmt(k)} <small>рад/м</small>`;
  $("graphPoint").textContent = `ТОЧКА X = ${fmt(state.waveType === "standing" ? lambda / 4 : 0)} М`;
}

function resizeChart() {
  if (!chartCanvas) return;
  const rect = chartCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  chartCanvas.width = Math.round(rect.width * dpr);
  chartCanvas.height = Math.round(rect.height * dpr);
  chartContext.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawChart();
}

function drawChart() {
  if (!chartCanvas || !chartCanvas.clientWidth) return;
  const ctx = chartContext;
  const width = chartCanvas.clientWidth;
  const height = chartCanvas.clientHeight;
  const left = 42, right = 14, top = 12, bottom = 27;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  if (plotW <= 0 || plotH <= 0) return;

  ctx.clearRect(0, 0, width, height);
  ctx.font = "10px Arial";
  ctx.strokeStyle = "#263b47";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = top + plotH * i / 4;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(width - right, y); ctx.stroke();
    const label = (state.amplitude - i * state.amplitude / 2).toFixed(1);
    ctx.fillStyle = "#78909c"; ctx.textAlign = "right";
    ctx.fillText(label, left - 8, y + 3);
  }
  for (let i = 0; i <= 4; i++) {
    const x = left + plotW * i / 4;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + plotH); ctx.stroke();
    ctx.fillStyle = "#78909c"; ctx.textAlign = "center";
    ctx.fillText((i / (4 * state.frequency) * 4).toFixed(2), x, height - 8);
  }

  const period = 1 / state.frequency;
  const xPoint = state.waveType === "standing" ? state.wavelength / 4 : 0;
  const sampleCount = Math.max(120, Math.floor(plotW));
  ctx.beginPath();
  for (let i = 0; i <= sampleCount; i++) {
    const t = 4 * period * i / sampleCount;
    const x = left + plotW * i / sampleCount;
    const yValue = waveY(xPoint, t);
    const y = top + plotH / 2 - (yValue / Math.max(state.amplitude, 0.01)) * (plotH / 2);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = "#55e2ef";
  ctx.lineWidth = 2;
  ctx.stroke();

  const currentPhase = ((state.time % (4 * period)) + 4 * period) % (4 * period);
  const cursorX = left + plotW * currentPhase / (4 * period);
  ctx.strokeStyle = "#ffc56b";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(cursorX, top); ctx.lineTo(cursorX, top + plotH); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#9aabb5";
  ctx.textAlign = "center";
  ctx.fillText("Время, с", left + plotW / 2, height - 1);
  ctx.save();
  ctx.translate(10, top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Смещение, м", 0, 0);
  ctx.restore();
}

amplitudeInput.addEventListener("input", () => {
  state.amplitude = Number(amplitudeInput.value);
  updateReadouts();
});
frequencyInput.addEventListener("input", () => {
  state.frequency = Number(frequencyInput.value);
  updateReadouts();
});
wavelengthInput.addEventListener("input", () => {
  state.wavelength = Number(wavelengthInput.value);
  updateReadouts();
  rebuildStandingMarkers();
});

document.querySelectorAll(".segment").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".segment").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    state.waveType = button.dataset.wave;
    $("modelState").textContent = state.waveType === "travel" ? "БЕГУЩАЯ ВОЛНА" : "СТОЯЧАЯ ВОЛНА";
    rebuildStandingMarkers();
    updateReadouts();
  });
});

$("playPause").addEventListener("click", event => {
  state.playing = !state.playing;
  event.currentTarget.textContent = state.playing ? "Ⅱ" : "▶";
  event.currentTarget.setAttribute("aria-label", state.playing ? "Пауза" : "Продолжить");
  $("runState").textContent = state.playing ? "ЗАПУЩЕНО" : "ПАУЗА";
});

$("reset").addEventListener("click", () => {
  Object.assign(state, defaults, { time: 0 });
  amplitudeInput.value = String(defaults.amplitude);
  frequencyInput.value = String(defaults.frequency);
  wavelengthInput.value = String(defaults.wavelength);
  updateReadouts();
  rebuildStandingMarkers();
});

$("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
document.addEventListener("click", event => {
  const sidebar = $("sidebar");
  if (window.innerWidth <= 760 && sidebar.classList.contains("open") &&
      !sidebar.contains(event.target) && !event.target.closest("#mobileMenu")) {
    sidebar.classList.remove("open");
  }
});

function updateClock() {
  $("clock").textContent = new Date().toLocaleTimeString("ru-RU", { hour12: false });
}
setInterval(updateClock, 1000);
updateClock();

if ("ResizeObserver" in window) {
  new ResizeObserver(() => { resizeRenderer(); resizeChart(); }).observe(sceneHost);
  new ResizeObserver(resizeChart).observe(chartCanvas);
} else {
  window.addEventListener("resize", () => { resizeRenderer(); resizeChart(); });
}

updateReadouts();
try {
  initScene();
  rebuildStandingMarkers();
} catch (error) {
  loading.textContent = "НЕ УДАЛОСЬ ЗАПУСТИТЬ 3D-МОДУЛЬ. ПРОВЕРЬТЕ ПОДКЛЮЧЕНИЕ К ИНТЕРНЕТУ.";
  console.error(error);
}
