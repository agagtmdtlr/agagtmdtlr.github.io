// GLB 모델을 돌려 보는 뷰어. 화면에 들어올 때 three.js와 모델을 불러오고, 실패하면 포스터 이미지를 남깁니다.
import { el } from './common.js';

const MODES = [['full', '완성'], ['clay', '클레이'], ['wire', '와이어'], ['normal', '노멀']];

export function createViewer({ src, poster, alt = '3D 모델', color }) {
  const box = el('div', { class: 'viewer', style: `--stage:${color ?? '#ddd'}` });
  if (poster) box.append(el('img', { src: poster, alt }));

  const seen = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    const message = el('span', { class: 'viewer-msg', role: 'status' }, '3D 모델 불러오는 중');
    box.append(message);
    try {
      await start(box, src, alt);
      message.remove();
    } catch (error) {
      console.error(error);
      message.textContent = '3D 모델을 열 수 없어 이미지로 보여 드려요';
    }
  }, { rootMargin: '200px' });
  seen.observe(box);
  return box;
}

async function start(box, url, alt) {
  const T = await import('./vendor/three.bundle.js');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.NeutralToneMapping;

  let gltf;
  try {
    gltf = await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder).loadAsync(url);
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  const model = gltf.scene;
  const scene = new T.Scene();
  scene.environment = new T.PMREMGenerator(renderer).fromScene(new T.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(model);

  // 모델 크기에 맞춰 조명, 바닥 그림자, 카메라를 놓습니다.
  const bounds = new T.Box3().setFromObject(model);
  const { center, radius } = bounds.getBoundingSphere(new T.Sphere());
  const light = new T.DirectionalLight('#fff4e0', 2.6);
  light.position.set(-1.4, 2.4, 1.8).multiplyScalar(radius).add(center);
  light.target.position.copy(center);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.normalBias = 0.02 * radius;
  Object.assign(light.shadow.camera, { left: -1.6 * radius, right: 1.6 * radius, top: 1.6 * radius, bottom: -1.6 * radius, near: 0.01 * radius, far: 8 * radius });
  const floor = new T.Mesh(new T.PlaneGeometry(radius * 30, radius * 30), new T.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(center.x, bounds.min.y, center.z);
  floor.receiveShadow = true;
  scene.add(light, light.target, floor);

  const clay = new T.MeshStandardMaterial({ color: '#e9e2da', roughness: 0.85 });
  const normal = new T.MeshNormalMaterial();
  const fill = new T.MeshBasicMaterial({ color: '#fff6e4', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const wireLine = new T.LineBasicMaterial({ color: '#201715', transparent: true, opacity: 0.55 });
  const meshes = [];
  let triangles = 0;
  model.traverse((o) => {
    if (!o.isMesh) return;
    const materials = [o.material].flat();
    o.castShadow = !materials.some((m) => m.transparent);
    o.receiveShadow = true;
    meshes.push({ mesh: o, full: o.material });
    triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3 * (o.isInstancedMesh ? o.count : 1);
  });

  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${alt}. 드래그하면 돌아갑니다.`);
  const camera = new T.PerspectiveCamera(26, 1, radius / 100, radius * 100);
  const controls = new T.OrbitControls(camera, canvas);
  controls.target.copy(center);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minPolarAngle = Math.PI * 0.15;
  controls.maxPolarAngle = Math.PI * 0.52;
  // 휴대폰에서 세로로 밀면 페이지가 스크롤되고, 가로로 밀면 모델이 돌아갑니다.
  canvas.style.touchAction = 'pan-y';
  const direction = new T.Vector3(0.6, 0.3, 1).normalize();

  let dirty = true;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const half = Math.min(13 * Math.PI / 180, Math.atan(Math.tan(13 * Math.PI / 180) * camera.aspect));
    const offset = camera.position.clone().sub(center);
    if (offset.lengthSq() > 0 && camera.userData.placed) direction.copy(offset).normalize();
    camera.position.copy(center).addScaledVector(direction, radius / Math.sin(half) * 1.06);
    // 아래쪽 단추에 모델이 가리지 않게 화면을 조금 올립니다.
    camera.setViewOffset(w, h, 0, 28, w, h);
    camera.userData.placed = true;
    dirty = true;
  };

  function setMode(mode) {
    for (const item of meshes) {
      const { mesh, full } = item;
      mesh.material = { full, clay, wire: fill, normal }[mode];
      if (mode === 'wire' && !item.lines) mesh.add(item.lines = new T.LineSegments(new T.WireframeGeometry(mesh.geometry), wireLine));
      if (item.lines) item.lines.visible = mode === 'wire';
    }
    for (const b of modes.children) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    dirty = true;
  }
  const modes = el('div', { class: 'modes', role: 'group', 'aria-label': '보기 방식' }, MODES.map(([mode, label]) => {
    const button = el('button', { type: 'button', 'data-mode': mode }, label);
    button.addEventListener('click', () => setMode(mode));
    return button;
  }));

  const mixer = gltf.animations.length ? new T.AnimationMixer(model) : null;
  if (mixer) mixer.clipAction(gltf.animations[0]).play();

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  controls.autoRotate = !calm.matches;
  controls.autoRotateSpeed = 1.1;
  controls.addEventListener('start', () => { controls.autoRotate = false; });
  controls.addEventListener('change', () => { dirty = true; });

  resize();
  setMode('full');
  renderer.render(scene, camera);
  box.append(canvas, el('div', { class: 'viewer-bar' }, modes, el('span', { class: 'tris' }, `삼각형 ${Math.round(triangles).toLocaleString('ko-KR')}개`)));
  box.classList.add('on');

  let last = 0;
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    controls.update(dt);
    if (mixer && !calm.matches) { mixer.update(dt); dirty = true; }
    if (dirty) { dirty = false; renderer.render(scene, camera); }
  };
  new ResizeObserver(resize).observe(box);
  // 화면 밖에서는 그리지 않습니다.
  new IntersectionObserver(([entry]) => {
    last = performance.now();
    renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
  }).observe(box);
}
