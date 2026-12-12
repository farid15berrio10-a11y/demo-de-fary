import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { models, type ModelRef } from "./model-catalog";
import { FAULT_PART, type PumpPartId } from "./pump3d-data";

export interface PumpConditionSnapshot {
  vib: number;
  tempBearing: number;
  tempMotor: number;
}

export interface PumpSceneOptions {
  modelRef?: ModelRef;
  container: HTMLElement;
  labelsContainer: HTMLElement;
  initialPartId?: PumpPartId | null;
  initialExploded?: boolean;
  initialXray?: boolean;
  initialLabels?: boolean;
  onSelectPart?: (id: PumpPartId | null) => void;
  onConditionUpdate?: (snapshot: PumpConditionSnapshot) => void;
  onReady?: () => void;
}

export interface PumpSceneController {
  selectPart: (id: PumpPartId | null, opts?: { focus?: boolean }) => void;
  focusPart: (id: PumpPartId) => void;
  flyToView: (view: "general" | "explosion") => void;
  setExploded: (exploded: boolean) => void;
  setDrive: (running: boolean, rpm: number) => void;
  setXray: (xray: boolean) => void;
  setShowLabels: (show: boolean) => void;
  dispose: () => void;
}

const CY = 1.6;

type CameraViews = Record<
  "general" | "explosion",
  readonly [readonly [number, number, number], readonly [number, number, number]]
>;

// Encuadres de model-3d, adaptados al visor integrado.
const CAMERAS: Record<ModelRef, CameraViews> = {
  "ACT-014": {
    general: [
      [-0.8, 3.4, 8.4],
      [-1.35, 1.55, 0],
    ],
    explosion: [
      [-1.4, 4.8, 10.5],
      [-1.7, 1.6, 0],
    ],
  },
  "ACT-012": {
    general: [
      [2.5, 3.1, 7.6],
      [2.45, 1.5, 0],
    ],
    explosion: [
      [3.4, 5, 12.5],
      [3.4, 1.6, 0],
    ],
  },
  "BS-2950": {
    general: [
      [8.0, 4.8, 9.2],
      [0.2, 1.5, 0],
    ],
    explosion: [
      [12.0, 6.8, 15.5],
      [1.2, 1.6, 0],
    ],
  },
};

export function mountPump3DScene(options: PumpSceneOptions): PumpSceneController {
  const model = models[options.modelRef ?? "BS-2950"];
  const VIEWS = CAMERAS[model.ref];
  const motorOnly = model.ref === "ACT-012";
  const pumpOnly = model.ref === "ACT-014";
  const {
    container,
    labelsContainer,
    initialPartId = model.primary,
    initialExploded = false,
    initialXray = true,
    initialLabels = true,
    onSelectPart,
    onConditionUpdate,
    onReady,
  } = options;

  let width = Math.max(container.clientWidth, 320);
  let height = Math.max(container.clientHeight, 320);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  function updateProjection() {
    camera.aspect = width / height;
    camera.zoom = Math.min(1, camera.aspect / (pumpOnly ? 1.14 : motorOnly ? 0.85 : 1.25));
    camera.updateProjectionMatrix();
  }
  updateProjection();
  const startView = initialExploded ? VIEWS.explosion : VIEWS.general;
  camera.position.set(startView[0][0], startView[0][1], startView[0][2]);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = envTarget.texture;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(startView[1][0], startView[1][1], startView[1][2]);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxDistance = 26;
  controls.minDistance = 2.2;
  controls.maxPolarAngle = Math.PI * 0.55;
  controls.autoRotateSpeed = 1.1;

  // ---------- Luces ----------
  scene.add(new THREE.HemisphereLight(0xbcd6ff, 0x1a2433, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(6, 10, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -9;
  key.shadow.camera.right = 9;
  key.shadow.camera.top = 9;
  key.shadow.camera.bottom = -9;
  key.shadow.camera.far = 30;
  key.shadow.bias = -0.0004;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x7dd3fc, 0.9);
  rim.position.set(-7, 4, -6);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xffe0b3, 0.45);
  fill.position.set(-3, 3, 7);
  scene.add(fill);

  // ---------- Materiales ----------
  const std = (
    color: number,
    roughness = 0.5,
    metalness = 0.55,
    extra: THREE.MeshStandardMaterialParameters = {},
  ) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const MAT = {
    blue: std(0x1f5fa8, 0.42, 0.35),
    blueDark: std(0x174a82, 0.5, 0.35),
    casing: std(0x2b6cb0, 0.38, 0.4),
    steel: std(0x9fb0c0, 0.32, 0.9),
    steelDark: std(0x4b5a6a, 0.45, 0.8),
    castIron: std(0x55626f, 0.65, 0.5),
    bronze: std(0xc9973f, 0.3, 0.85),
    orange: std(0xf97316, 0.55, 0.2),
    yellow: std(0xeab308, 0.5, 0.15, {
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    black: std(0x151a21, 0.6, 0.3),
    glass: std(0x7dd3fc, 0.08, 0.0, {
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    amber: std(0xf59e0b, 0.25, 0.1, { emissive: 0x92400e, emissiveIntensity: 0.7 }),
    darkHole: std(0x05080c, 0.9, 0.1),
  };

  // ---------- Geometrías orientadas ----------
  function cylX(r1: number, r2: number, len: number, seg = 36, open = false) {
    const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1, open);
    g.rotateZ(Math.PI / 2);
    return g;
  }
  const cylY = (r1: number, r2: number, len: number, seg = 32, open = false) =>
    new THREE.CylinderGeometry(r1, r2, len, seg, 1, open);
  function cylZ(r1: number, r2: number, len: number, seg = 32) {
    const g = new THREE.CylinderGeometry(r1, r2, len, seg);
    g.rotateX(Math.PI / 2);
    return g;
  }

  // ---------- Texturas canvas ----------
  function hazardTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const x = c.getContext("2d");
    if (x) {
      x.fillStyle = "#eab308";
      x.fillRect(0, 0, 256, 64);
      x.fillStyle = "#111827";
      for (let i = -64; i < 256; i += 64) {
        x.beginPath();
        x.moveTo(i, 64);
        x.lineTo(i + 28, 0);
        x.lineTo(i + 56, 0);
        x.lineTo(i + 28, 64);
        x.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.x = 6;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function nameplateTexture(title: string, line1: string, line2: string, line3: string) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const x = c.getContext("2d");
    if (x) {
      x.fillStyle = "#0f172a";
      x.fillRect(0, 0, 512, 256);
      x.strokeStyle = "#38bdf8";
      x.lineWidth = 8;
      x.strokeRect(10, 10, 492, 236);
      x.textAlign = "center";
      x.fillStyle = "#e2e8f0";
      x.font = "bold 44px system-ui, sans-serif";
      x.fillText(title, 256, 72);
      x.font = "32px system-ui, sans-serif";
      x.fillStyle = "#7dd3fc";
      x.fillText(line1, 256, 128);
      x.fillStyle = "#cbd5e1";
      x.font = "28px system-ui, sans-serif";
      x.fillText(line2, 256, 178);
      x.fillText(line3, 256, 222);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // ---------- Helpers de construcción ----------
  const pumpGroup = new THREE.Group();
  scene.add(pumpGroup);
  const explodables: { obj: THREE.Group; base: THREE.Vector3; dir: THREE.Vector3 }[] = [];
  const rotatingAssemblies: THREE.Group[] = [];

  function makeAssembly(dir: [number, number, number], atCenterline = false) {
    const g = new THREE.Group();
    g.position.set(0, atCenterline ? CY : 0, 0);
    explodables.push({ obj: g, base: g.position.clone(), dir: new THREE.Vector3(...dir) });
    pumpGroup.add(g);
    return g;
  }

  function addMesh(
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    partId?: PumpPartId,
  ) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    if (partId) m.userData["partId"] = partId;
    parent.add(m);
    return m;
  }

  function boltCircleX(
    parent: THREE.Object3D,
    cx: number,
    radius: number,
    count: number,
    mat: THREE.Material,
    partId: PumpPartId,
    boltR = 0.045,
    boltLen = 0.2,
    cy = CY,
  ) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      addMesh(
        parent,
        cylX(boltR, boltR, boltLen, 10),
        mat,
        cx,
        cy + Math.cos(a) * radius,
        Math.sin(a) * radius,
        partId,
      );
    }
  }

  function boltCircleY(
    parent: THREE.Object3D,
    cx: number,
    cz: number,
    cyTop: number,
    radius: number,
    count: number,
    mat: THREE.Material,
    partId: PumpPartId,
  ) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      addMesh(
        parent,
        cylY(0.045, 0.045, 0.2, 10),
        mat,
        cx + Math.cos(a) * radius,
        cyTop,
        cz + Math.sin(a) * radius,
        partId,
      );
    }
  }

  /* ================= SUCCIÓN ================= */
  const suctionGroup = makeAssembly([-2.0, 0, 0]);
  if (!motorOnly) {
    addMesh(suctionGroup, cylX(0.42, 0.42, 0.85), MAT.blue, -2.75, CY, 0, "succion");
    addMesh(suctionGroup, cylX(0.64, 0.64, 0.12), MAT.steelDark, -3.2, CY, 0, "succion");
    boltCircleX(suctionGroup, -3.28, 0.52, 8, MAT.steel, "succion");
    const spool = addMesh(
      suctionGroup,
      cylX(0.4, 0.4, 1.1, 36, true),
      MAT.glass,
      -3.85,
      CY,
      0,
      "succion",
    );
    spool.castShadow = false;
    addMesh(suctionGroup, cylX(0.62, 0.62, 0.12), MAT.steelDark, -4.45, CY, 0, "succion");
    addMesh(suctionGroup, cylX(0.34, 0.34, 0.04), MAT.darkHole, -4.52, CY, 0, "succion");
    boltCircleX(suctionGroup, -4.53, 0.5, 8, MAT.steel, "succion");
  }

  /* ================= CARCASA VOLUTA ================= */
  const casingGroup = makeAssembly([-1.35, 0, 0]);
  if (!motorOnly) {
    addMesh(casingGroup, cylX(1.05, 1.05, 0.95, 48), MAT.casing, -1.9, CY, 0, "carcasa");
    const ringGeo = new THREE.TorusGeometry(0.88, 0.13, 14, 48);
    ringGeo.rotateY(Math.PI / 2);
    addMesh(casingGroup, ringGeo, MAT.casing, -2.34, CY, 0, "carcasa");
    addMesh(casingGroup, cylX(0.82, 0.82, 0.1), MAT.casing, -1.4, CY, 0, "carcasa");
    for (const zs of [-1, 1]) {
      addMesh(
        casingGroup,
        new THREE.BoxGeometry(0.5, 0.8, 0.18),
        MAT.casing,
        -1.9,
        0.72,
        zs * 0.55,
        "carcasa",
      );
      addMesh(
        casingGroup,
        new THREE.BoxGeometry(0.7, 0.12, 0.34),
        MAT.steelDark,
        -1.9,
        0.4,
        zs * 0.55,
        "carcasa",
      );
      addMesh(casingGroup, cylY(0.05, 0.05, 0.14, 6), MAT.steel, -2.12, 0.5, zs * 0.55, "carcasa");
      addMesh(casingGroup, cylY(0.05, 0.05, 0.14, 6), MAT.steel, -1.68, 0.5, zs * 0.55, "carcasa");
    }
    addMesh(casingGroup, cylY(0.07, 0.07, 0.16, 6), MAT.steel, -2.3, CY + 1.02, 0.3, "carcasa");
    if (pumpOnly) {
      addMesh(
        casingGroup,
        new THREE.BoxGeometry(1.02, 0.54, 0.05),
        MAT.steelDark,
        -1.9,
        CY - 0.28,
        1,
        "carcasa",
      );
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 0.48),
        std(0xffffff, 0.4, 0.5, {
          map: nameplateTexture(
            "BOMBA ACT-014",
            "Q 125 m³/h · H 45 m",
            "DN80 × DN50 · PN16",
            "COD. ACT-014",
          ),
        }),
      );
      plate.position.set(-1.9, CY - 0.28, 1.035);
      plate.userData["partId"] = "carcasa";
      casingGroup.add(plate);
    }
  }

  /* ================= DESCARGA ================= */
  const dischargeGroup = makeAssembly([0, 1.0, 0]);
  if (!motorOnly) {
    addMesh(dischargeGroup, cylY(0.55, 0.42, 0.55), MAT.blue, -1.45, 2.55, 0, "descarga");
    addMesh(dischargeGroup, cylY(0.38, 0.38, 0.7), MAT.blue, -1.45, 3.05, 0, "descarga");
    addMesh(dischargeGroup, cylY(0.6, 0.6, 0.12), MAT.steelDark, -1.45, 3.45, 0, "descarga");
    boltCircleY(dischargeGroup, -1.45, 0, 3.55, 0.48, 8, MAT.steel, "descarga");
    const spool = addMesh(
      dischargeGroup,
      cylY(0.36, 0.36, 0.95, 36, true),
      MAT.glass,
      -1.45,
      3.95,
      0,
      "descarga",
    );
    spool.castShadow = false;
    addMesh(dischargeGroup, cylY(0.58, 0.58, 0.12), MAT.steelDark, -1.45, 4.48, 0, "descarga");
    addMesh(dischargeGroup, cylY(0.3, 0.3, 0.04), MAT.darkHole, -1.45, 4.55, 0, "descarga");
  }

  /* ================= RODETE + EJE ================= */
  const impellerAssembly = makeAssembly([-0.55, 0, 0], true);
  const impellerRot = new THREE.Group();
  impellerAssembly.add(impellerRot);
  rotatingAssemblies.push(impellerRot);
  if (!motorOnly) {
    addMesh(impellerRot, cylX(0.82, 0.82, 0.09), MAT.bronze, -1.68, 0, 0, "rodete");
    for (let i = 0; i < 6; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(-1.92, 0, 0);
      pivot.rotation.x = (i / 6) * Math.PI * 2;
      impellerRot.add(pivot);
      const blade = addMesh(
        pivot,
        new THREE.BoxGeometry(0.32, 0.55, 0.07),
        MAT.bronze,
        0,
        0.52,
        0,
        "rodete",
      );
      blade.rotation.y = -0.5;
    }
    addMesh(impellerRot, cylX(0.23, 0.23, 0.55), MAT.bronze, -1.9, 0, 0, "rodete");
    const ringGeo = new THREE.RingGeometry(0.52, 0.82, 48);
    ringGeo.rotateY(Math.PI / 2);
    const front = new THREE.Mesh(ringGeo, std(0xc9973f, 0.3, 0.85, { side: THREE.DoubleSide }));
    front.position.set(-2.16, 0, 0);
    front.castShadow = true;
    front.userData["partId"] = "rodete";
    impellerRot.add(front);
    addMesh(
      impellerRot,
      cylX(0.54, 0.54, 0.2, 36, true),
      std(0xc9973f, 0.3, 0.85, { side: THREE.DoubleSide }),
      -2.2,
      0,
      0,
      "rodete",
    );
    addMesh(impellerRot, cylX(0.14, 0.14, 0.85), MAT.steel, -1.3, 0, 0, "eje");
  }

  /* ================= SELLO MECÁNICO ================= */
  const sealGroup = makeAssembly([-0.1, 0, 0]);
  if (!motorOnly) {
    addMesh(sealGroup, cylX(0.4, 0.4, 0.22), MAT.steelDark, -1.28, CY, 0, "sello");
    addMesh(sealGroup, cylX(0.29, 0.29, 0.3), MAT.castIron, -1.08, CY, 0, "sello");
    boltCircleX(sealGroup, -1.36, 0.33, 4, MAT.steel, "sello", 0.04, 0.16);
    addMesh(sealGroup, cylY(0.045, 0.045, 0.35, 10), MAT.steel, -1.15, CY + 0.42, 0, "sello");
  }

  /* ================= RODAMIENTO ================= */
  const bearingGroup = makeAssembly([0.8, 0, 0]);
  if (!motorOnly) {
    addMesh(bearingGroup, cylX(0.48, 0.48, 1.05, 40), MAT.castIron, -0.32, CY, 0, "rodamiento");
    addMesh(bearingGroup, cylX(0.53, 0.53, 0.08), MAT.steelDark, -0.82, CY, 0, "rodamiento");
    addMesh(bearingGroup, cylX(0.53, 0.53, 0.08), MAT.steelDark, 0.18, CY, 0, "rodamiento");
    for (const fx of [-0.66, -0.32, 0.02]) {
      const finGeo = new THREE.TorusGeometry(0.52, 0.045, 10, 40);
      finGeo.rotateY(Math.PI / 2);
      addMesh(bearingGroup, finGeo, MAT.castIron, fx, CY, 0, "rodamiento");
    }
    addMesh(
      bearingGroup,
      new THREE.BoxGeometry(0.75, 0.95, 0.85),
      MAT.castIron,
      -0.32,
      0.82,
      0,
      "rodamiento",
    );
    addMesh(
      bearingGroup,
      new THREE.BoxGeometry(1.05, 0.12, 1.15),
      MAT.steelDark,
      -0.32,
      0.4,
      0,
      "rodamiento",
    );
    addMesh(bearingGroup, cylY(0.09, 0.09, 0.18, 12), MAT.steel, -0.32, CY + 0.55, 0, "rodamiento");
    const cup = addMesh(
      bearingGroup,
      new THREE.SphereGeometry(0.12, 18, 14),
      MAT.amber,
      -0.32,
      CY + 0.72,
      0,
      "rodamiento",
    );
    cup.scale.y = 0.85;
    addMesh(
      bearingGroup,
      cylZ(0.13, 0.13, 0.07, 24),
      MAT.amber,
      -0.32,
      CY - 0.18,
      0.47,
      "rodamiento",
    );
  }

  /* ================= EJE INTERMEDIO + ACOPLE ================= */
  const couplingAssembly = makeAssembly([1.35, 0, 0], true);
  const couplingRot = new THREE.Group();
  couplingAssembly.add(couplingRot);
  rotatingAssemblies.push(couplingRot);
  {
    if (!motorOnly) {
      addMesh(
        couplingRot,
        cylX(0.13, 0.13, pumpOnly ? 1.65 : 2.1),
        MAT.steel,
        pumpOnly ? -0.175 : 0.05,
        0,
        0,
        "eje",
      );
      addMesh(couplingRot, cylX(0.34, 0.34, 0.18), MAT.steelDark, 0.58, 0, 0, "acople");
    }
    addMesh(couplingRot, cylX(0.27, 0.27, 0.24), MAT.orange, 0.82, 0, 0, "acople");
    if (!pumpOnly)
      addMesh(couplingRot, cylX(0.34, 0.34, 0.18), MAT.steelDark, 1.08, 0, 0, "acople");
    if (!pumpOnly)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addMesh(
          couplingRot,
          cylX(0.04, 0.04, 0.72, 10),
          MAT.steel,
          0.83,
          Math.cos(a) * 0.24,
          Math.sin(a) * 0.24,
          "acople",
        );
      }
  }

  /* ================= PROTECCIÓN DEL ACOPLE ================= */
  const guardGroup = makeAssembly([0, 0.85, 0]);
  if (!motorOnly) {
    const shellGeo = new THREE.CylinderGeometry(0.52, 0.52, 1.3, 28, 1, true, 0, Math.PI);
    shellGeo.rotateZ(Math.PI / 2);
    const shell = addMesh(guardGroup, shellGeo, MAT.yellow, 0.83, CY, 0, "guardia");
    shell.castShadow = false;
    for (const lx of [0.32, 1.34]) {
      for (const zs of [-1, 1]) {
        addMesh(
          guardGroup,
          new THREE.BoxGeometry(0.08, 1.25, 0.08),
          MAT.steelDark,
          lx,
          0.98,
          zs * 0.52,
          "guardia",
        );
      }
    }
  }

  /* ================= MOTOR ================= */
  const motorGroup = makeAssembly([2.0, 0, 0]);
  if (!pumpOnly) {
    addMesh(motorGroup, cylX(0.92, 0.92, 2.15, 48), MAT.blue, 2.55, CY, 0, "motor");
    addMesh(motorGroup, cylX(0.78, 0.88, 0.35, 40), MAT.blueDark, 1.32, CY, 0, "motor");
    addMesh(motorGroup, cylX(0.92, 0.72, 0.4, 40), MAT.blueDark, 3.72, CY, 0, "motor");
    const flangeGeo = new THREE.TorusGeometry(0.86, 0.07, 12, 44);
    flangeGeo.rotateY(Math.PI / 2);
    addMesh(motorGroup, flangeGeo, MAT.blueDark, 1.48, CY, 0, "motor");
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const fin = addMesh(
        motorGroup,
        new THREE.BoxGeometry(2.0, 0.13, 0.05),
        MAT.blueDark,
        2.55,
        CY + Math.cos(a) * 0.97,
        Math.sin(a) * 0.97,
        "motor",
      );
      fin.rotation.x = a;
    }
    for (const fx of [1.95, 3.15]) {
      for (const zs of [-1, 1]) {
        addMesh(
          motorGroup,
          new THREE.BoxGeometry(0.3, 0.85, 0.18),
          MAT.blueDark,
          fx,
          0.78,
          zs * 0.58,
          "motor",
        );
        addMesh(
          motorGroup,
          new THREE.BoxGeometry(0.52, 0.12, 0.36),
          MAT.blueDark,
          fx,
          0.4,
          zs * 0.58,
          "motor",
        );
      }
    }
    addMesh(motorGroup, cylY(0.05, 0.05, 0.2, 10), MAT.steelDark, 2.0, CY + 1.02, 0, "motor");
    addMesh(
      motorGroup,
      new THREE.TorusGeometry(0.16, 0.045, 10, 24),
      MAT.steelDark,
      2.0,
      CY + 1.24,
      0,
      "motor",
    );
    if (motorOnly) {
      addMesh(motorGroup, cylX(0.34, 0.34, 0.1, 32), MAT.steelDark, 1.13, CY, 0, "motor");
      const cover = new THREE.TorusGeometry(0.3, 0.045, 10, 36);
      cover.rotateY(Math.PI / 2);
      addMesh(motorGroup, cover, MAT.steel, 1.07, CY, 0, "motor");
      addMesh(motorGroup, cylX(0.18, 0.18, 0.12, 24), MAT.black, 1.05, CY, 0, "motor");
    }
    const plateTex = motorOnly
      ? nameplateTexture(
          "MOTOR ACT-012",
          "18,5 kW · 3500 rpm",
          "400 V · IP55 · 60 Hz",
          "COD. ACT-012",
        )
      : nameplateTexture(
          "BOMBA BS-2950",
          "18,5 kW · 2950 rpm",
          "Q 125 m³/h   H 45 m",
          "IP55 · 50 Hz · 400 V",
        );
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.57),
      new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4, metalness: 0.5 }),
    );
    plate.position.set(2.55, CY + 0.02, 1.07);
    plate.userData["partId"] = "motor";
    motorGroup.add(plate);
  }

  /* ================= VENTILADOR + CUBIERTA ================= */
  const fanAssembly = makeAssembly([2.0, 0, 0], true);
  const fanRot = new THREE.Group();
  fanAssembly.add(fanRot);
  rotatingAssemblies.push(fanRot);
  if (!pumpOnly) {
    if (motorOnly)
      addMesh(fanRot, new THREE.BoxGeometry(0.55, 0.07, 0.16), MAT.steelDark, 0.88, 0.17, 0, "eje");
    const shaftRadius = motorOnly ? 0.16 : 0.13;
    addMesh(fanRot, cylX(shaftRadius, shaftRadius, 1.1), MAT.steel, 1.25, 0, 0, "eje");
    addMesh(fanRot, cylX(0.22, 0.22, 0.28), MAT.steelDark, 3.82, 0, 0, "ventilador");
    for (let i = 0; i < 7; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(3.82, 0, 0);
      pivot.rotation.x = (i / 7) * Math.PI * 2;
      fanRot.add(pivot);
      const blade = addMesh(
        pivot,
        new THREE.BoxGeometry(0.07, 0.62, 0.3),
        MAT.steelDark,
        0,
        0.5,
        0,
        "ventilador",
      );
      blade.rotation.y = 0.55;
    }
  }

  const fanCoverGroup = makeAssembly([2.95, 0, 0]);
  if (!pumpOnly) {
    addMesh(
      fanCoverGroup,
      cylX(0.99, 0.99, 0.62, 44, true),
      std(0x174a82, 0.5, 0.35, { side: THREE.DoubleSide }),
      4.0,
      CY,
      0,
      "ventilador",
    );
    addMesh(fanCoverGroup, cylX(0.99, 0.99, 0.08), MAT.blueDark, 4.33, CY, 0, "ventilador");
    boltCircleX(fanCoverGroup, 3.72, 0.9, 6, MAT.steel, "ventilador", 0.04, 0.14);
    for (const r of [0.3, 0.55, 0.8]) {
      const g = new THREE.TorusGeometry(r, 0.035, 8, 40);
      g.rotateY(Math.PI / 2);
      addMesh(fanCoverGroup, g, MAT.steelDark, 4.39, CY, 0, "ventilador");
    }
    for (let i = 0; i < 3; i++) {
      const bar = addMesh(
        fanCoverGroup,
        new THREE.BoxGeometry(0.045, 1.78, 0.07),
        MAT.steelDark,
        4.39,
        CY,
        0,
        "ventilador",
      );
      bar.rotation.x = (i / 3) * Math.PI;
    }
    addMesh(fanCoverGroup, cylX(0.17, 0.17, 0.1, 20), MAT.steelDark, 4.4, CY, 0, "ventilador");
  }

  /* ================= CAJA DE TERMINALES ================= */
  const terminalGroup = makeAssembly([2.0, 0.75, 0]);
  if (!pumpOnly) {
    addMesh(
      terminalGroup,
      new THREE.BoxGeometry(1.15, 0.5, 0.85),
      MAT.blueDark,
      2.45,
      CY + 1.18,
      0,
      "terminal",
    );
    addMesh(
      terminalGroup,
      new THREE.BoxGeometry(1.27, 0.1, 0.97),
      MAT.steelDark,
      2.45,
      CY + 1.48,
      0,
      "terminal",
    );
    for (const dx of [-0.5, 0.5]) {
      for (const dz of [-0.38, 0.38]) {
        addMesh(
          terminalGroup,
          cylY(0.04, 0.04, 0.1, 6),
          MAT.steel,
          2.45 + dx,
          CY + 1.56,
          dz,
          "terminal",
        );
      }
    }
    addMesh(
      terminalGroup,
      cylZ(0.11, 0.11, 0.28, 16),
      MAT.black,
      2.45,
      CY + 1.05,
      0.55,
      "terminal",
    );
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.45, CY + 1.0, 0.68),
      new THREE.Vector3(2.45, 2.15, 0.9),
      new THREE.Vector3(2.45, 1.0, 0.95),
      new THREE.Vector3(2.45, 0.45, 0.72),
    ]);
    addMesh(
      terminalGroup,
      new THREE.TubeGeometry(curve, 24, 0.05, 10),
      MAT.black,
      0,
      0,
      0,
      "terminal",
    );
  }

  /* ================= BANCADA / BASE ================= */
  const baseGroup = makeAssembly([0, 0, 0]);
  {
    const length = pumpOnly ? 5.3 : motorOnly ? 3.5 : 8.4;
    const cx = pumpOnly ? -1.55 : motorOnly ? 2.75 : 0.3;
    const pads = pumpOnly ? [-3.9, 0.7] : motorOnly ? [1.3, 4.2] : [-3.6, 4.2];
    addMesh(
      baseGroup,
      new THREE.BoxGeometry(length, 0.22, 2.3),
      MAT.steelDark,
      cx,
      0.24,
      0,
      "base",
    );
    addMesh(
      baseGroup,
      new THREE.BoxGeometry(length - 0.3, 0.06, 2.0),
      MAT.castIron,
      cx,
      0.38,
      0,
      "base",
    );
    const hazard = new THREE.MeshStandardMaterial({
      map: hazardTexture(),
      roughness: 0.6,
      metalness: 0.2,
    });
    addMesh(baseGroup, new THREE.BoxGeometry(length, 0.16, 0.03), hazard, cx, 0.24, 1.16, "base");
    for (const px of pads) {
      for (const pz of [-0.95, 0.95]) {
        addMesh(baseGroup, cylY(0.22, 0.26, 0.14, 20), MAT.black, px, 0.07, pz, "base");
      }
    }
  }

  // Una llamada de dibujo por material y pieza dentro de cada conjunto móvil.
  // El vidrio y la carcasa de rayos X mantienen su orden de transparencia.
  const batches = new Map<string, THREE.Mesh[]>();
  pumpGroup.traverse((mesh) => {
    if (!(mesh instanceof THREE.Mesh) || Array.isArray(mesh.material)) return;
    if (mesh.material.transparent || mesh.material === MAT.casing) return;
    const key = [
      mesh.parent?.id,
      mesh.userData["partId"],
      mesh.material.id,
      mesh.castShadow,
      mesh.receiveShadow,
    ].join("/");
    const batch = batches.get(key) ?? [];
    batch.push(mesh);
    batches.set(key, batch);
  });
  for (const meshes of batches.values()) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map((mesh) => {
      mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    const merged = mergeGeometries(geometries);
    geometries.forEach((g) => g.dispose());
    if (!merged) continue;
    const first = meshes[0]!;
    const combined = new THREE.Mesh(merged, first.material);
    combined.userData = first.userData;
    combined.castShadow = first.castShadow;
    combined.receiveShadow = first.receiveShadow;
    first.parent!.add(combined);
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
  }
  batches.clear();

  // Solo los grupos cambian de posición al rotar, vibrar o separar la bomba.
  const partMeshes = new Map<PumpPartId, THREE.Mesh[]>();
  pumpGroup.traverse((mesh) => {
    if (!(mesh instanceof THREE.Mesh)) return;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    mesh.geometry.computeBoundingBox();
    const id = mesh.userData["partId"] as PumpPartId;
    const part = partMeshes.get(id) ?? [];
    part.push(mesh);
    partMeshes.set(id, part);
  });

  /* ================= PARTÍCULAS DE FLUJO ================= */
  const N_FLOW = 340;
  const flowPos = new Float32Array(N_FLOW * 3);
  const flowParticles = Array.from({ length: N_FLOW }, () => ({
    p: Math.random(),
    r: Math.sqrt(Math.random()) * 0.3,
    a: Math.random() * Math.PI * 2,
    jitter: 0.8 + Math.random() * 0.45,
  }));
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(flowPos, 3).setUsage(THREE.DynamicDrawUsage),
  );
  const flowMat = new THREE.PointsMaterial({
    color: 0x38bdf8,
    size: 0.075,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const flowPoints = new THREE.Points(flowGeo, flowMat);
  flowPoints.raycast = () => {};
  flowPoints.frustumCulled = false;
  scene.add(flowPoints);

  function flowPosition(pt: (typeof flowParticles)[number], out: THREE.Vector3) {
    const { p, r, a } = pt;
    if (p < 0.45) {
      const t = p / 0.45;
      out.set(-4.7 + t * 2.55, CY + Math.cos(a) * r, Math.sin(a) * r);
    } else if (p < 0.75) {
      const t = (p - 0.45) / 0.3;
      const th = a + t * 5.2;
      const rad = 0.3 + t * 0.62;
      out.set(-2.15 + t * 0.3, CY + Math.cos(th) * rad, Math.sin(th) * rad);
    } else {
      const t = (p - 0.75) / 0.25;
      const rr = r * 0.55 * (1 - t * 0.6);
      out.set(
        -1.8 + Math.min(1, t * 3) * 0.35 + Math.cos(a) * rr * 0.4,
        CY + 0.92 + t * 1.85,
        Math.sin(a) * rr,
      );
    }
    return out;
  }

  // Compartir el pulso solo entre materiales del rodamiento.
  const faultMaterials = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();
  for (const mesh of partMeshes.get(FAULT_PART) ?? []) {
    const original = mesh.material as THREE.MeshStandardMaterial;
    let material = faultMaterials.get(original);
    if (!material) {
      material = original.clone();
      material.emissive.setHex(0xff2a00);
      faultMaterials.set(original, material);
    }
    mesh.material = material;
  }

  // ---------- Etiquetas flotantes ----------
  const LABELS: {
    id: PumpPartId;
    text: string;
    obj: THREE.Object3D;
    off: THREE.Vector3;
    el?: HTMLButtonElement;
  }[] = [
    {
      id: "succion",
      text: "Succión",
      obj: suctionGroup,
      off: new THREE.Vector3(-4.45, CY + 0.55, 0),
    },
    {
      id: "carcasa",
      text: pumpOnly ? "Bomba ACT-014" : "Carcasa voluta",
      obj: casingGroup,
      off: new THREE.Vector3(-1.9, CY + 1.2, 0.2),
    },
    {
      id: "descarga",
      text: "Descarga",
      obj: dischargeGroup,
      off: new THREE.Vector3(-1.45, 4.6, 0),
    },
    {
      id: "rodete",
      text: "Rodete",
      obj: impellerAssembly,
      off: new THREE.Vector3(-1.9, 0.95, 0.35),
    },
    {
      id: "rodamiento",
      text: "Rodamiento · FALLA",
      obj: bearingGroup,
      off: new THREE.Vector3(-0.32, CY + 0.85, 0.2),
    },
    {
      id: "acople",
      text: "Acople",
      obj: couplingAssembly,
      off: new THREE.Vector3(0.83, 0.62, 0.3),
    },
    {
      id: "motor",
      text: motorOnly ? "Motor ACT-012" : "Motor",
      obj: motorGroup,
      off: new THREE.Vector3(2.55, CY + 0.4, 1.02),
    },
    {
      id: "terminal",
      text: "Caja de terminales",
      obj: terminalGroup,
      off: new THREE.Vector3(2.45, CY + 1.62, 0),
    },
    {
      id: "ventilador",
      text: "Ventilador",
      obj: fanCoverGroup,
      off: new THREE.Vector3(4.3, CY + 0.95, 0),
    },
    {
      id: "base",
      text: "Bancada",
      obj: baseGroup,
      off: new THREE.Vector3(pumpOnly ? -3.6 : 3.9, 0.35, 1.15),
    },
  ];

  labelsContainer.innerHTML = "";
  for (const l of LABELS) {
    if (!partMeshes.has(l.id)) continue;
    const el = document.createElement("button");
    el.type = "button";
    el.className = `pump3d-label${l.id === FAULT_PART ? " is-fault" : ""}`;
    el.textContent = l.text;
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      selectPart(l.id, { focus: true, notify: true });
    });
    labelsContainer.appendChild(el);
    l.el = el;
  }

  const _v = new THREE.Vector3();
  labelsContainer.hidden = !initialLabels;
  function updateLabels() {
    if (labelsContainer.hidden) return;
    for (const l of LABELS) {
      if (!l.el) continue;
      // El render ya actualizó las matrices del conjunto y de la cámara.
      _v.copy(l.off).applyMatrix4(l.obj.matrixWorld).project(camera);
      const hidden = _v.z > 1 || Math.abs(_v.x) > 1.02 || Math.abs(_v.y) > 1.02;
      if (l.el.hidden !== hidden) l.el.hidden = hidden;
      if (hidden) continue;
      const x = (_v.x * 0.5 + 0.5) * width;
      const y = (-_v.y * 0.5 + 0.5) * height;
      l.el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -130%)`;
    }
  }

  // ---------- Estado ----------
  const state = {
    on: true,
    rpmTargetManual: model.rpm,
    rpmActual: 0,
    explode: initialExploded ? 1 : 0,
    explodeTarget: initialExploded ? 1 : 0,
    showFlow: !motorOnly,
    faultLevel: motorOnly ? 0 : 1,
    vib: 0,
    tempMotor: 24,
    tempBearing: 24,
    angle: 0,
  };

  let selectedId: PumpPartId | null = initialPartId;
  const selectionHelper = new THREE.Box3Helper(new THREE.Box3(), 0xffa028);
  if (!Array.isArray(selectionHelper.material)) selectionHelper.material.depthTest = false;
  selectionHelper.renderOrder = 999;
  scene.add(selectionHelper);
  let camAnim: {
    t: number;
    dur: number;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTgt: THREE.Vector3;
    toTgt: THREE.Vector3;
  } | null = null;

  const meshBox = new THREE.Box3();
  function partBox(id: PumpPartId, box: THREE.Box3) {
    box.makeEmpty();
    const meshes = partMeshes.get(id);
    if (!meshes) return null;
    for (const mesh of meshes) {
      meshBox.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld);
      box.union(meshBox);
    }
    return box;
  }

  // Three.js ya propagó la rotación y el desplazamiento de este cuadro.
  scene.onBeforeRender = () => {
    if (!selectedId) return;
    partBox(selectedId, selectionHelper.box);
    selectionHelper.updateMatrixWorld(true);
  };

  function flyTo(pos: readonly [number, number, number], tgt: readonly [number, number, number]) {
    camAnim = {
      t: 0,
      dur: 1.0,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      fromTgt: controls.target.clone(),
      toTgt: new THREE.Vector3(tgt[0], tgt[1], tgt[2]),
    };
  }

  function focusPart(id: PumpPartId) {
    if (!inView) pumpGroup.updateMatrixWorld();
    const box = partBox(id, new THREE.Box3());
    if (!box) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.length() / 2, 0.4);
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 1e-4) dir.set(1, 0.6, 1);
    dir.normalize();
    const dist = THREE.MathUtils.clamp(radius * 3.2, 2.6, 11);
    const pos = center.clone().addScaledVector(dir, dist);
    flyTo([pos.x, pos.y, pos.z], [center.x, center.y, center.z]);
  }

  function selectPart(id: PumpPartId | null, opts: { focus?: boolean; notify?: boolean } = {}) {
    if (id && !partMeshes.has(id)) return;
    selectedId = id;
    selectionHelper.visible = selectedId !== null;
    for (const l of LABELS) l.el?.classList.toggle("is-active", l.id === selectedId);
    if (opts.focus && id) focusPart(id);
    if (opts.notify) onSelectPart?.(id);
  }

  function setExplode(f: number) {
    state.explode = f;
    for (const e of explodables) {
      e.obj.position.copy(e.base).addScaledVector(e.dir, f);
    }
  }

  function setXray(on: boolean) {
    const casing = motorOnly ? MAT.blue : MAT.casing;
    if (casing.transparent === on) return;
    casing.transparent = on;
    casing.opacity = on ? 0.28 : 1;
    casing.depthWrite = !on;
    casing.needsUpdate = true;
  }

  // ---------- Interacción con puntero ----------
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  const onControlsStart = () => {
    camAnim = null;
  };
  controls.addEventListener("start", onControlsStart);

  const onPointerDown = (e: PointerEvent) => {
    downX = e.clientX;
    downY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerNDC.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObject(pumpGroup, true);
    for (const hit of hits) {
      let node: THREE.Object3D | null = hit.object;
      while (node && !node.userData["partId"]) node = node.parent;
      if (node?.userData["partId"]) {
        selectPart(node.userData["partId"] as PumpPartId, { focus: true, notify: true });
        return;
      }
    }
    selectPart(null, { notify: true });
  };

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointerup", onPointerUp);

  // ---------- ResizeObserver ----------
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = Math.max(Math.floor(entry.contentRect.width), 280);
      const h = Math.max(Math.floor(entry.contentRect.height), 240);
      if (w === width && h === height) continue;
      width = w;
      height = h;
      updateProjection();
      renderer.setSize(width, height);
    }
  });
  resizeObserver.observe(container);

  // Al desplazarse fuera del visor, las lecturas siguen activas sin dibujar en la GPU.
  let inView = true;
  const visibilityObserver =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          inView = entries.at(-1)?.isIntersecting ?? true;
        });
  visibilityObserver?.observe(container);

  // ---------- Condición simulada ----------
  function updateCondition(dt: number) {
    const r = state.rpmActual / model.rpm;
    const fault = state.faultLevel;
    const flicker = fault * Math.abs(Math.sin(performance.now() * 0.02)) * 1.3;
    const noise = state.rpmActual > 50 ? Math.random() : 0;
    state.vib = motorOnly
      ? 0.5 + 1.2 * r * r + noise * 0.12
      : 0.4 + 1.7 * r * r + fault * 5.4 + flicker + noise * 0.15;
    if (state.rpmActual < 60) state.vib *= state.rpmActual / 60;
    const tempTargetM = 24 + 58 * Math.min(1.25, Math.pow(r, 3));
    const tempTargetB = 24 + 26 * r * r + fault * 30 * Math.min(1, r * 2);
    state.tempMotor += (tempTargetM - state.tempMotor) * Math.min(1, dt * 0.06);
    state.tempBearing += (tempTargetB - state.tempBearing) * Math.min(1, dt * 0.08);

    onConditionUpdate?.({
      vib: state.vib,
      tempBearing: state.tempBearing,
      tempMotor: state.tempMotor,
    });
  }

  // ---------- Bucle de animación ----------
  let previousTime: number | null = null;
  let t = 0;
  const _fp = new THREE.Vector3();
  let teleAcc = 0;
  let firstFrame = true;
  let rafId = 0;
  let disposed = false;

  setXray(initialXray);
  setExplode(initialExploded ? 1 : 0);
  selectPart(initialPartId, { focus: false, notify: false });
  updateCondition(0.1);

  function animate(now: number) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt =
      previousTime === null ? 0 : THREE.MathUtils.clamp((now - previousTime) / 1000, 0, 0.1);
    previousTime = now;
    t += dt;

    const target = state.on ? state.rpmTargetManual : 0;
    state.rpmActual += (target - state.rpmActual) * (1 - Math.exp(-dt / 0.75));
    if (Math.abs(target - state.rpmActual) < 0.5) state.rpmActual = target;

    const r = state.rpmActual / model.rpm;
    state.angle += r * 15 * dt;
    for (const g of rotatingAssemblies) g.rotation.x = state.angle;

    const v = state.vib || 0;
    pumpGroup.position.y = Math.sin(t * 68) * 0.0028 * v;
    pumpGroup.position.x = Math.cos(t * 54) * 0.0018 * v;
    pumpGroup.rotation.z = Math.sin(t * 61) * 0.0007 * v;

    const explodeFade = Math.max(0, 1 - state.explode * 2.2);
    flowMat.opacity = state.showFlow ? 0.92 * Math.min(1, r * 1.6) * explodeFade : 0;
    flowPoints.visible = flowMat.opacity > 0.02;
    if (flowPoints.visible) {
      for (let i = 0; i < N_FLOW; i++) {
        const pt = flowParticles[i]!;
        pt.p += dt * 0.16 * r * pt.jitter;
        if (pt.p > 1) {
          pt.p -= 1;
          pt.a = Math.random() * Math.PI * 2;
          pt.r = Math.sqrt(Math.random()) * 0.3;
        }
        flowPosition(pt, _fp);
        flowPos[i * 3] = _fp.x;
        flowPos[i * 3 + 1] = _fp.y;
        flowPos[i * 3 + 2] = _fp.z;
      }
      flowGeo.attributes["position"]!.needsUpdate = true;
    }

    const pulse = (Math.sin(t * 4.2) + 1) / 2;
    for (const material of faultMaterials.values()) {
      material.emissiveIntensity = (0.12 + pulse * 1.5) * (0.35 + 0.65 * Math.min(1, r));
    }

    if (Math.abs(state.explode - state.explodeTarget) > 0.0005) {
      setExplode(state.explode + (state.explodeTarget - state.explode) * Math.min(1, dt * 3));
    }

    teleAcc += dt;
    if (teleAcc > 0.12) {
      updateCondition(teleAcc);
      teleAcc = 0;
    }

    if (camAnim) {
      camAnim.t += dt / camAnim.dur;
      const k = Math.min(1, camAnim.t);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
      controls.target.lerpVectors(camAnim.fromTgt, camAnim.toTgt, e);
      if (k >= 1) camAnim = null;
    }

    controls.update();
    if (!inView && !firstFrame) return;
    renderer.render(scene, camera);
    updateLabels();

    if (firstFrame) {
      firstFrame = false;
      onReady?.();
    }
  }

  animate(performance.now());

  return {
    selectPart(id, opts = {}) {
      selectPart(id, { focus: Boolean(opts.focus), notify: false });
    },
    focusPart,
    flyToView(view) {
      const v = VIEWS[view];
      flyTo(v[0], v[1]);
    },
    setExploded(exploded) {
      state.explodeTarget = exploded ? 1 : 0;
      if (exploded) flyTo(VIEWS.explosion[0], VIEWS.explosion[1]);
      else flyTo(VIEWS.general[0], VIEWS.general[1]);
    },
    setDrive(running, rpm) {
      state.on = running;
      state.rpmTargetManual = THREE.MathUtils.clamp(rpm, 0, 3600);
    },
    setXray,
    setShowLabels(show) {
      labelsContainer.hidden = !show;
      updateLabels();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      visibilityObserver?.disconnect();
      controls.removeEventListener("start", onControlsStart);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      selectionHelper.dispose();
      controls.dispose();
      labelsContainer.innerHTML = "";

      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          geometries.add(obj.geometry);
          if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m));
          else materials.add(obj.material);
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => {
        const stdMat = m as THREE.MeshStandardMaterial;
        stdMat.map?.dispose();
        m.dispose();
      });
      envTarget.dispose();
      key.shadow.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
