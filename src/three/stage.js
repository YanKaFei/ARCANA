import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  makePackFrontTexture, makePackBackTexture, makeSealTexture, makeCardBackTexture,
  makeCardFaceTexture, makePaperNormalMap, makeRoughnessMap, makeShadowTexture,
  makeDustTexture
} from './textures.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOut = t => { t = clamp(t, 0, 1); return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

function resistance(raw) {
  const r = clamp(raw, 0, 1);
  const knee = .14, gain = .32;
  if (r <= knee) return r * gain;
  return knee * gain + (r - knee) * ((1 - knee * gain) / (1 - knee));
}

export function createStage({ canvas, cards, onProgress, onOpen, onOpened, onFlip, onAllRevealed, onCardSelect, onReady }) {
  let renderer, scene, camera, envRT, pmrem;
  let world, packGroup, packTray, coverPivot, ribbonGroup, sealWhole, sealHalves = [], cardGroup, waxDrips;
  let shadow, dust;
  let paperNormal, roughness;
  let mode = 'sealed';
  let reduced = false;
  let width = 1, height = 1;
  let pointer = { x: 0, y: 0, nx: 0, ny: 0, down: false, id: null, startX: 0, lastX: 0, moved: false };
  let dragProgress = 0, dragTarget = 0, openingProgress = 0, openStart = 0;
  let worldX = .62, worldXTarget = .62;
  let time = 0, last = performance.now(), raf = 0, disposed = false, visible = true, paused = false, introStart = 0;
  let revealStart = -1, revealIndex = 0;
  const stageCards = [];
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = -1;
  let hitMesh;

  function size() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const aspect = width / height;
    camera.position.z = aspect < .85 ? 5.9 : 4.65;
    camera.position.y = aspect < .85 ? .15 : .12;
    camera.lookAt(0, aspect < .85 ? -.28 : -.02, 0);
    if (packGroup) {
      packGroup.scale.setScalar(aspect < .85 ? .62 : .74);
      packGroup.position.y = aspect < .85 ? -.62 : -.02;
    }
    worldXTarget = aspect > 1.15 && mode === 'sealed' ? .66 : (mode === 'sealed' ? 0 : 0);
    if (world) world.position.x = worldX;
    if (cardGroup) {
      const mobile = aspect < .85;
      stageCards.forEach((c, i) => {
        if (mobile) {
          c.target.x = (i - 1) * .34;
          c.target.y = .55 - i * .22;
          c.target.z = .52 - i * .02;
          c.targetScale = .52;
        } else {
          c.target.x = (i - 1) * 1.02;
          c.target.y = .30;
          c.target.z = .30;
          c.targetScale = .76;
        }
        c.group.scale.setScalar(c.targetScale);
      });
    }
  }

  function makeMaterial(texture, opts = {}) {
    return new THREE.MeshPhysicalMaterial({
      map: texture,
      color: 0xffffff,
      metalness: opts.metalness ?? .18,
      roughness: opts.roughness ?? .46,
      clearcoat: opts.clearcoat ?? .45,
      clearcoatRoughness: opts.clearcoatRoughness ?? .32,
      iridescence: opts.iridescence ?? 0,
      iridescenceIOR: 1.3,
      iridescenceThicknessMinimum: 120,
      iridescenceThicknessMaximum: 380,
      specularIntensity: opts.specularIntensity ?? .4,
      normalMap: paperNormal,
      normalScale: new THREE.Vector2(opts.normal ?? .16, opts.normal ?? .16),
      roughnessMap: roughness,
      envMapIntensity: opts.env ?? .75,
      side: opts.side ?? THREE.FrontSide,
      transparent: Boolean(opts.transparent),
      opacity: opts.opacity ?? 1,
      depthWrite: opts.depthWrite ?? true
    });
  }

  function makeGoldMaterial() {
    return new THREE.MeshPhysicalMaterial({
      color: 0xb39a65, metalness: .82, roughness: .30,
      clearcoat: .25, clearcoatRoughness: .5,
      normalMap: paperNormal, normalScale: new THREE.Vector2(.06, .06),
      envMapIntensity: .95
    });
  }

  function buildPack(frontTex, backTex, sealTex, cardBackTex) {
    packGroup = new THREE.Group();
    world.add(packGroup);
    const gold = makeGoldMaterial();
    const dark = new THREE.MeshPhysicalMaterial({ color: 0x0b0b10, metalness: .2, roughness: .62, normalMap: paperNormal, normalScale: new THREE.Vector2(.15, .15), envMapIntensity: .4 });
    const velvet = new THREE.MeshStandardMaterial({ color: 0x2a1015, roughness: .96, metalness: 0, normalMap: paperNormal, normalScale: new THREE.Vector2(.45, .45), side: THREE.DoubleSide });

    // tray/back
    const back = new THREE.Mesh(new RoundedBoxGeometry(1.62, 2.47, .09, 4, .035), gold);
    back.position.z = -.115; packGroup.add(back);
    const interior = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 2.32), velvet);
    interior.position.z = -.066; packGroup.add(interior);
    // gold rims
    // small wax bores around the seal: the object has been handled
    waxDrips = new THREE.Group(); packGroup.add(waxDrips);
    const waxMat = new THREE.MeshPhysicalMaterial({ color: 0x632c37, roughness: .68, metalness: .02, clearcoat: .12, normalMap: paperNormal, normalScale: new THREE.Vector2(.4,.4) });
    for (let i=0;i<6;i++) { const a=-Math.PI*.78 + i*.31; const d=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),waxMat); d.position.set(Math.cos(a)*.19, .02+Math.sin(a)*.19, .191); d.scale.set(1,.55,.45); waxDrips.add(d); }
    const rimH = new RoundedBoxGeometry(1.66, .065, .23, 3, .018);
    for (const y of [-1.225, 1.225]) {
      const rim = new THREE.Mesh(rimH, gold); rim.position.y = y; packGroup.add(rim);
    }
    const rimV = new RoundedBoxGeometry(.065, 2.47, .23, 3, .018);
    for (const x of [-.805, .805]) {
      const rim = new THREE.Mesh(rimV, gold); rim.position.x = x; packGroup.add(rim);
    }
    // back plate with sigil
    const backPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.47, 2.30), new THREE.MeshPhysicalMaterial({ map: backTex, metalness: .1, roughness: .6, clearcoat: .2, normalMap: paperNormal, normalScale: new THREE.Vector2(.12, .12) }));
    backPlate.rotation.y = Math.PI; backPlate.position.z = -.162; packGroup.add(backPlate);

    // front cover on a bottom hinge
    coverPivot = new THREE.Group();
    coverPivot.position.set(0, -1.225, .105);
    packGroup.add(coverPivot);
    const coverBase = new THREE.Mesh(new RoundedBoxGeometry(1.54, 2.385, .05, 4, .022), gold);
    coverBase.position.set(0, 1.225, 0); coverPivot.add(coverBase);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.49, 2.32), makeMaterial(frontTex, { metalness: .25, roughness: .52, clearcoat: .35, normal: .14 }));
    face.position.set(0, 1.225, .031); coverPivot.add(face);
    const lining = new THREE.Mesh(new THREE.PlaneGeometry(1.47, 2.30), new THREE.MeshStandardMaterial({ color: 0x100c12, roughness: .9, metalness: .05 }));
    lining.position.set(0, 1.225, -.031); lining.rotation.y = Math.PI; coverPivot.add(lining);

    // ribbon (independent so it can fall before the cover opens)
    ribbonGroup = new THREE.Group(); packGroup.add(ribbonGroup);
    const ribbonMat = new THREE.MeshPhysicalMaterial({ color: 0x632c37, metalness: .12, roughness: .58, clearcoat: .18, normalMap: paperNormal, normalScale: new THREE.Vector2(.3, .3) });
    const band = new THREE.Mesh(new THREE.BoxGeometry(.105, 2.37, .012), ribbonMat);
    band.position.set(0, .0, .158); ribbonGroup.add(band);
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xa88b5b, metalness: .7, roughness: .38 });
    for (const x of [-.058, .058]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(.006, 2.37, .013), edgeMat);
      e.position.set(x, 0, .159); ribbonGroup.add(e);
    }
    // seal
    const sealSide = new THREE.MeshPhysicalMaterial({ color: 0x632c37, roughness: .62, metalness: .02, clearcoat: .22, normalMap: paperNormal, normalScale: new THREE.Vector2(.5, .5) });
    const sealFaceMat = new THREE.MeshPhysicalMaterial({ map: sealTex, roughness: .58, metalness: .03, clearcoat: .3, normalMap: paperNormal, normalScale: new THREE.Vector2(.6, .6) });
    sealWhole = new THREE.Mesh(new THREE.CylinderGeometry(.172, .176, .045, 48), [sealSide, sealFaceMat, sealSide]);
    sealWhole.rotation.x = Math.PI / 2; sealWhole.position.set(0, .02, .19); packGroup.add(sealWhole);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(.162, .006, 8, 48), edgeMat);
    torus.position.set(0, .02, .205); packGroup.add(torus);
    sealWhole.userData.torus = torus;

    // wax halves (hidden)
    const halfMat = new THREE.MeshPhysicalMaterial({ map: sealTex, roughness: .6, metalness: .02, side: THREE.DoubleSide });
    for (let i = 0; i < 2; i++) {
      const g = new THREE.CircleGeometry(.171, 32, i * Math.PI, Math.PI);
      const m = new THREE.Mesh(g, halfMat);
      m.position.set(0, .02, .207); m.visible = false; packGroup.add(m); sealHalves.push(m);
    }

    // hit proxy
    hitMesh = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.05, .5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    hitMesh.position.set(0, 0, .2); packGroup.add(hitMesh);
  }

  function buildCards(cardData, cardBackTex, faceTextures) {
    cardGroup = new THREE.Group(); world.add(cardGroup);
    const backMatBase = new THREE.MeshPhysicalMaterial({ map: cardBackTex, metalness: .22, roughness: .45, clearcoat: .5, normalMap: paperNormal, normalScale: new THREE.Vector2(.18, .18), envMapIntensity: .8 });
    const edge = makeGoldMaterial();
    const holoVert = `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }
    `;
    const holoFrag = `
      uniform float uTime; uniform float uHover; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),3.0);
        float band=sin((vUv.x*2.2+vUv.y*1.35)*11.0-uTime*.32)*.5+.5;
        vec3 gold=vec3(.80,.66,.40), cold=vec3(.45,.58,.69), rose=vec3(.56,.33,.38);
        vec3 col=mix(gold,cold,band); col=mix(col,rose,smoothstep(.35,1.0,vUv.y)*.35);
        float a=(f*.35+.018)*(.55+uHover*.35);
        gl_FragColor=vec4(col,a);
      }
    `;
    cardData.forEach((card, i) => {
      const group = new THREE.Group();
      const frontMat = makeMaterial(faceTextures[i], { metalness: .02, roughness: .84, clearcoat: .03, iridescence: .04, normal: .05, env: .20, specularIntensity: .18 });
      const mats = [edge, edge, edge, edge, frontMat, backMatBase];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.64, .022), mats);
      group.add(mesh);
      const holo = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.62), new THREE.ShaderMaterial({
        vertexShader: holoVert, fragmentShader: holoFrag, transparent: true, depthWrite: false,
        blending: THREE.NormalBlending, uniforms: { uTime: { value: 0 }, uHover: { value: 0 } }
      }));
      holo.position.z = .0122; group.add(holo);
      group.rotation.y = Math.PI;
      group.position.set(0, 0, -.02 - i * .008);
      group.visible = false;
      cardGroup.add(group);
      stageCards.push({
        data: card, group, mesh, holo,
        base: group.position.clone(), target: new THREE.Vector3((i - 1) * 1.12, 0, .82),
        hover: 0, hoverTarget: 0, flip: 0, flipTarget: 0, revealed: false, homeRotY: Math.PI,
        index: i
      });
    });
  }

  async function init() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .88;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, width / height, .1, 50);
    camera.position.set(0, .12, 4.65);
    camera.lookAt(0, -.02, 0);
    world = new THREE.Group(); scene.add(world);
    size();

    const pmremGen = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    envRT = pmremGen.fromScene(room, .05);
    room.dispose(); pmremGen.dispose();
    scene.environment = envRT.texture;
    scene.environmentIntensity = .26;
    const key = new THREE.DirectionalLight(0xffe7c2, 1.45); key.position.set(-3.1, 4.2, 4.2); scene.add(key);
    const rim = new THREE.DirectionalLight(0xa9bbd6, .9); rim.position.set(3.2, 1.2, -2.1); scene.add(rim);
    const fill = new THREE.DirectionalLight(0x6d5a78, .42); fill.position.set(1.6, -2.5, 3.0); scene.add(fill);
    scene.add(new THREE.HemisphereLight(0x6b6c82, 0x09090c, .25));

    paperNormal = makePaperNormalMap(256);
    roughness = makeRoughnessMap();

    const [frontTex, backTex, sealTex, cardBackTex] = await Promise.all([
      makePackFrontTexture(), makePackBackTexture(), makeSealTexture(), makeCardBackTexture()
    ]);
    buildPack(frontTex, backTex, sealTex, cardBackTex);
    const faceTextures = await Promise.all(cards.map(c => makeCardFaceTexture(c)));
    buildCards(cards, cardBackTex, faceTextures);
    size();

    // shadow / floor
    shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.4), new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, opacity: .8, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, -1.42, .15); world.add(shadow);

    // dust in the key light, sparse and small
    const dustGeo = new THREE.BufferGeometry();
    const n = 54, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - .5) * 3.4;
      pos[i * 3 + 1] = (Math.random() - .3) * 2.8;
      pos[i * 3 + 2] = (Math.random() - .5) * 1.8 - .2;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: makeDustTexture(), color: 0xf4d9a7, size: .018, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    world.add(dust);

    window.addEventListener('resize', size);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', () => { pointer.nx = 0; pointer.ny = 0; });
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = performance.now(); });
    introStart = performance.now() / 1000 - .05;
    onReady?.();
    requestAnimationFrame(loop);
  }

  function localPoint(e) {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    pointer.nx = (pointer.x / r.width) * 2 - 1;
    pointer.ny = -((pointer.y / r.height) * 2 - 1);
    ndc.set(pointer.nx, pointer.ny);
    raycaster.setFromCamera(ndc, camera);
  }

  function onDown(e) {
    if (mode !== 'sealed') return;
    localPoint(e);
    const hits = raycaster.intersectObject(hitMesh, false);
    if (!hits.length) return;
    e.preventDefault();
    pointer.down = true; pointer.id = e.pointerId; pointer.startX = e.clientX; pointer.lastX = e.clientX; pointer.moved = false;
    dragTarget = dragProgress;
    canvas.setPointerCapture?.(e.pointerId);
    canvas.classList.add('grabbing');
  }

  function onMove(e) {
    if (disposed) return;
    localPoint(e);
    if (pointer.down && e.pointerId === pointer.id) {
      const dx = e.clientX - pointer.startX;
      if (Math.abs(dx - (pointer.lastX - pointer.startX)) > 0) pointer.moved = true;
      const travel = Math.max(180, Math.min(width * .52, 420));
      const raw = (dx + (dragProgress / .95) * travel * .3) / travel;
      dragTarget = clamp(resistance(Math.max(0, raw)), 0, 1);
      if (dx < -4) dragTarget = clamp(dragProgress, 0, dragProgress);
      pointer.lastX = e.clientX;
      onProgress?.(dragTarget);
      return;
    }
    if (mode === 'open' || mode === 'revealing' || mode === 'revealed') {
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(stageCards.map(c => c.mesh), false);
      const next = hits.length ? stageCards.find(c => c.mesh === hits[0].object)?.index ?? -1 : -1;
      if (next !== hovered) { hovered = next; canvas.style.cursor = next >= 0 ? 'pointer' : 'default'; }
    } else {
      hovered = -1;
    }
  }

  function onUp(e) {
    if (!pointer.down) return;
    pointer.down = false;
    canvas.classList.remove('grabbing');
    if (dragTarget >= .55) {
      breakSeal();
    } else {
      dragTarget = 0;
      onProgress?.(0);
    }
    pointer.id = null;
  }

  function breakSeal() {
    if (mode !== 'sealed') return false;
    mode = 'opening';
    openStart = time;
    openingProgress = 0;
    dragTarget = 1;
    sealWhole.visible = false;
    sealWhole.userData.torus.visible = false;
    if (waxDrips) waxDrips.visible = false;
    sealHalves.forEach(h => h.visible = true);
    worldXTarget = 0;
    onOpen?.();
    return true;
  }

  function reveal() {
    if (mode === 'revealing' || mode === 'revealed') return;
    if (mode !== 'open') return;
    mode = 'revealing';
    revealStart = time;
    revealIndex = 0;
    stageCards.forEach((c, i) => { c.flipTarget = 1; c.flipStart = time + .12 + i * .38; c.flipDuration = .62; c.revealed = false; c.flip = 0; });
  }

  function setReduced(v) { reduced = Boolean(v); }
  function pause() { paused = true; }
  function play() { paused = false; last = performance.now(); }
  function skipOpening() {
    if (mode !== 'opening') return;
    mode = 'open'; packGroup.visible = false; sealHalves.forEach(h => h.visible = false); ribbonGroup.visible = false; coverPivot.rotation.x = -2.12; onProgress?.(1); onOpened?.();
  }
  function setActive(i) { hovered = i; }

  function updateSeal(dt) {
    if (mode === 'sealed') {
      dragProgress = damp(dragProgress, dragTarget, 10, dt);
      const p = dragProgress;
      sealWhole.position.x = p * .22;
      sealWhole.rotation.z = -p * .45;
      sealWhole.position.y = .02 - p * .03;
      ribbonGroup.position.x = p * .03;
      ribbonGroup.rotation.z = -p * .03;
      packGroup.rotation.y = pointer.down ? p * .05 : packGroup.rotation.y;
    }
    if (mode === 'opening') {
      const t = time - openStart;
      openingProgress = clamp(t / 2.1, 0, 1);
      // seal halves split
      const s = easeOut(clamp(t / .45, 0, 1));
      sealHalves.forEach((h, i) => {
        const dir = i ? 1 : -1;
        h.position.x = dir * s * .28;
        h.position.y = .02 - s * .3 - s * s * .2;
        h.position.z = .207 + s * .08;
        h.rotation.z = dir * s * .7;
      });
      // ribbon falls
      const r = easeInOut(clamp((t - .1) / .8, 0, 1));
      ribbonGroup.position.y = -r * 2.6;
      ribbonGroup.rotation.z = r * .35;
      ribbonGroup.rotation.x = r * .2;
      ribbonGroup.visible = r < .99;
      // cover opens
      const c = easeInOut(clamp((t - .2) / 1.1, 0, 1));
      coverPivot.rotation.x = -c * 2.12;
      coverPivot.position.y = -1.225 - c * .12;
      // cards rise after cover begins
      const cr = easeOut(clamp((t - .72) / 1.15, 0, 1));
      stageCards.forEach(c => { if (!Number.isFinite(c.targetScale)) c.targetScale = .78; });
      stageCards.forEach((card, i) => {
        if (cr <= 0) return;
        card.group.visible = true;
        const stagger = clamp((cr - i * .09) / (1 - i * .09), 0, 1);
        card.group.position.x = lerp(0, card.target.x, stagger);
        card.group.position.y = lerp(.0, card.target.y + Math.sin(time * 1.2 + i) * .01, stagger);
        card.group.position.z = lerp(-.02 - i * .008, card.target.z, stagger);
        card.group.rotation.y = Math.PI;
        card.group.rotation.z = 0;
        card.group.rotation.x = lerp(0, .04, stagger);
        const ts = Number.isFinite(c.targetScale) ? c.targetScale : .78;
        card.group.scale.setScalar(lerp(ts * .92, ts, stagger));
      });
      worldX = damp(worldX, 0, 2.5, dt);
      if (t > 2.25) { mode = 'open'; openingProgress = 1; packGroup.visible = false; onProgress?.(1); onOpened?.(); openStart = -9999; }
    }
  }

  function updateCards(dt, t) {
    stageCards.forEach((card, i) => {
      const isHover = hovered === i && mode !== 'sealed' && mode !== 'opening';
      card.hoverTarget = isHover ? 1 : 0;
      card.hover = damp(card.hover, card.hoverTarget, 8, dt);
      if (mode === 'open' || mode === 'revealing' || mode === 'revealed') {
        if (!card.group.visible) { card.group.visible = true; }
        const baseX = card.target.x;
        const targetScale = Number.isFinite(card.targetScale) ? card.targetScale : .78;
        const safeScale = Number.isFinite(card.group.scale.x) ? card.group.scale.x : targetScale;
        card.group.scale.setScalar(damp(safeScale, targetScale + card.hover * .03, 6, dt));
        card.group.position.x = damp(card.group.position.x, baseX + card.hover * (card.target.x > 0 ? .12 : card.target.x < 0 ? -.12 : 0), 6, dt);
        card.group.position.y = damp(card.group.position.y, card.target.y + card.hover * .06 + (reduced ? 0 : Math.sin(t * .65 + i * 1.3) * .018), 4, dt);
        card.group.position.z = damp(card.group.position.z, card.target.z + card.hover * .14, 5, dt);
        const targetRotY = card.flip > 0 ? Math.PI * (1 - card.flip) : Math.PI;
        card.group.rotation.y = damp(card.group.rotation.y, targetRotY, 8, dt);
        card.group.rotation.x = damp(card.group.rotation.x, card.hover * -.12 + (pointer.ny * .02), 5, dt);
        const zBase = card.data.orientation === 'reversed' && card.flip > .55 ? Math.PI : 0;
        card.group.rotation.z = damp(card.group.rotation.z, zBase + card.hover * (pointer.nx * .035), 6, dt);
        card.holo.material.uniforms.uTime.value = t + i * 2.3;
        card.holo.material.uniforms.uHover.value = card.hover;
      }
      if (mode === 'revealing') {
        if (t >= card.flipStart && card.flip < .001) {
          card.flip = .001;
          card.flipStarted = true;
          onFlip?.(i, card.data);
        }
        if (card.flipStarted && !card.revealed) {
          const u = clamp((t - card.flipStart) / card.flipDuration, 0, 1);
          card.flip = easeInOut(u);
          if (u >= 1) {
            card.revealed = true;
            if (stageCards.every(c => c.revealed)) { mode = 'revealed'; onAllRevealed?.(); }
          }
        }
      }
    });
  }

  function update(t, dt) {
    worldX = damp(worldX, worldXTarget, 2.4, dt);
    world.position.x = worldX;
    if (mode === 'sealed') {
      const intro = reduced ? 1 : clamp((t - introStart) / 2.1, 0, 1);
      const introEase = 1 - Math.pow(1 - intro, 3);
      const narrow = width < 620;
      const baseScale = narrow ? .54 : (height / width > 1.18 ? .62 : .74);
      packGroup.scale.setScalar(baseScale * (.93 + .07 * introEase));
      packGroup.position.y = damp(packGroup.position.y, (narrow ? -.80 : (height / width > 1.18 ? -.62 : -.02)) + (1 - introEase) * .16 + (reduced ? 0 : Math.sin(t * 1.1) * .022), 3, dt);
      packGroup.rotation.x = damp(packGroup.rotation.x, pointer.ny * -.055, 3, dt);
      packGroup.rotation.y = damp(packGroup.rotation.y, pointer.nx * .14 + (1 - introEase) * -.16, 3, dt);
      packGroup.rotation.z = damp(packGroup.rotation.z, pointer.nx * -.012, 3, dt);
      if (!pointer.down) dragProgress = damp(dragProgress, 0, 8, dt);
      updateSeal(dt);
    } else if (mode === 'opening') {
      updateSeal(dt);
      packGroup.rotation.x = damp(packGroup.rotation.x, .02, 2, dt);
      packGroup.rotation.y = damp(packGroup.rotation.y, 0, 2, dt);
      packGroup.rotation.z = damp(packGroup.rotation.z, 0, 2, dt);
    } else {
      packGroup.rotation.x = damp(packGroup.rotation.x, .02, 2, dt);
      packGroup.rotation.y = damp(packGroup.rotation.y, 0, 2, dt);
      packGroup.rotation.z = damp(packGroup.rotation.z, 0, 2, dt);
      packGroup.position.y = damp(packGroup.position.y, (height / width > 1.18 ? -2.6 : -2.75), 2, dt);
      packGroup.position.z = damp(packGroup.position.z, -.9, 2, dt);
      updateSeal(dt);
    }
    updateCards(dt, t);
    if (shadow) shadow.material.opacity = damp(shadow.material.opacity, mode === 'sealed' ? .7 : .38, 2, dt);
    if (dust) {
      dust.rotation.y = Math.sin(t * .04) * .08;
      dust.position.y = Math.sin(t * .13) * .04;
      dust.material.opacity = .22 + Math.sin(t * .5) * .05;
    }
    camera.position.x = damp(camera.position.x, pointer.nx * .035, 2, dt);
    camera.position.y = damp(camera.position.y, .12 + pointer.ny * .025, 2, dt);
    camera.lookAt(0, -.02, 0);
    if (mode === 'sealed') onProgress?.(dragProgress);
  }

  function loop(now) {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    if (!visible || paused) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; time = now / 1000;
    update(time, dt);
    renderer.render(scene, camera);
  }

  function reset() {
    mode = 'sealed'; dragProgress = 0; dragTarget = 0; openingProgress = 0; revealStart = -1; hovered = -1;
    packGroup.visible = true;
    if (waxDrips) waxDrips.visible = true;
    sealWhole.visible = true; sealWhole.userData.torus.visible = true;
    sealHalves.forEach(h => { h.visible = false; h.position.set(0, .02, .207); h.rotation.set(0, 0, 0); });
    ribbonGroup.visible = true; ribbonGroup.position.set(0, 0, 0); ribbonGroup.rotation.set(0, 0, 0);
    coverPivot.rotation.x = 0; coverPivot.position.y = -1.225;
    stageCards.forEach((c, i) => {
      c.group.visible = false; c.flip = 0; c.flipTarget = 0; c.revealed = false; c.hover = 0;
      c.group.position.set(0, 0, -.02 - i * .008);
      c.group.rotation.set(0, Math.PI, 0);
      c.group.scale.setScalar(1);
    });
    worldX = 0.66; worldXTarget = 0.66;
    onProgress?.(0);
  }

  function dispose() {
    disposed = true; cancelAnimationFrame(raf);
    window.removeEventListener('resize', size);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    scene?.traverse(o => { o.geometry?.dispose?.(); if (Array.isArray(o.material)) o.material.forEach(m => { m.map?.dispose?.(); m.dispose?.(); }); else { o.material?.map?.dispose?.(); o.material?.dispose?.(); } });
    envRT?.dispose(); renderer?.dispose();
  }

  init().catch(err => { console.error('ARCANA stage failed: ' + (err?.stack || err)); console.error(err); onReady?.({ error: err }); });

  return {
    breakSeal, reveal, reset, setReduced, setActive, dispose, pause, play, skipOpening,
    get mode() { return mode; },
    get progress() { return dragProgress; },
    get cards() { return stageCards; },
    get scene() { return scene; },
    get camera() { return camera; }
  };
}
