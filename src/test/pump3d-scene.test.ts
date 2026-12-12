import { afterEach, expect, it, vi } from "vitest";
import * as THREE from "three";
import { mountPump3DScene } from "@/lib/pump3d-scene";
import { models } from "@/lib/model-catalog";
import { PUMP_PARTS_ORDER } from "@/lib/pump3d-data";

// jsdom no tiene WebGL. Conservamos la geometría, las matrices y los controles de Three.js.
const render = vi.fn((scene: THREE.Scene, camera: THREE.Camera) => {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  (scene.onBeforeRender as () => void)();
});

vi.mock("three", async (original) => ({
  ...(await original<typeof import("three")>()),
  WebGLRenderer: class {
    domElement = document.createElement("canvas");
    shadowMap = {};
    setSize() {}
    setPixelRatio() {}
    setClearColor() {}
    dispose() {}
    render = render;
  },
  PMREMGenerator: class {
    fromScene() {
      return { texture: null, dispose() {} };
    }
    dispose() {}
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  render.mockClear();
});

function setupScene() {
  let frame: FrameRequestCallback;
  let visibility: (entries: { isIntersecting: boolean }[]) => void;
  vi.stubGlobal("requestAnimationFrame", (next: FrameRequestCallback) => {
    frame = next;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: typeof visibility) {
        visibility = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.spyOn(performance, "now").mockReturnValue(0);
  const container = document.createElement("div");
  const labelsContainer = document.createElement("div");
  const onConditionUpdate = vi.fn();
  return {
    container,
    labelsContainer,
    onConditionUpdate,
    frame: (time: number) => frame(time),
    visibility: (visible: boolean) => visibility([{ isIntersecting: visible }]),
  };
}

it("preserva el detalle y la selección al agrupar la bomba y evita dibujar fuera de pantalla", () => {
  const { container, labelsContainer, onConditionUpdate, frame, visibility } = setupScene();
  const controller = mountPump3DScene({
    container,
    labelsContainer,
    onConditionUpdate,
    initialExploded: true,
  });
  const [scene] = render.mock.calls[0]!;
  const meshes: THREE.Mesh[] = [];
  scene.traverse((node) => {
    if (node instanceof THREE.Mesh) meshes.push(node);
  });
  const triangles = meshes.reduce((n, mesh) => n + mesh.geometry.index!.count / 3, 0);
  expect(meshes.length).toBeLessThanOrEqual(65);
  expect(triangles).toBe(16154);
  expect(
    meshes.filter((m) => m.castShadow).reduce((sum, m) => sum + m.geometry.index!.count / 3, 0),
  ).toBe(15952);
  expect(new Set(meshes.map((m) => m.userData["partId"]))).toEqual(new Set(PUMP_PARTS_ORDER));
  const light = scene.children.find(
    (node) => node instanceof THREE.DirectionalLight && node.castShadow,
  ) as THREE.DirectionalLight;
  expect(light.shadow.mapSize.toArray()).toEqual([2048, 2048]);
  const helper = scene.children.find(
    (node) => node instanceof THREE.Box3Helper,
  ) as THREE.Box3Helper;
  const casing = meshes.find((mesh) => mesh.userData["partId"] === "carcasa")!
    .material as THREE.Material;
  expect(casing.transparent).toBe(true);
  controller.setXray(false);
  expect(casing.transparent).toBe(false);
  controller.setExploded(false);
  for (const [i, id] of PUMP_PARTS_ORDER.entries()) {
    controller.selectPart(id, { focus: true });
    frame((i + 1) * 50);
    expect(helper.box.isEmpty()).toBe(false);
    for (const mesh of meshes.filter((m) => m.userData["partId"] === id)) {
      expect(helper.box.containsBox(new THREE.Box3().setFromObject(mesh))).toBe(true);
    }
  }
  const flow = scene.children.find((node) => node instanceof THREE.Points) as THREE.Points;
  expect(flow.visible).toBe(true);
  expect(flow.geometry.getAttribute("position").count).toBe(340);
  controller.setShowLabels(false);
  expect(labelsContainer.hidden).toBe(true);
  visibility(false);
  render.mockClear();
  onConditionUpdate.mockClear();
  frame(750);
  frame(850);
  expect(render).not.toHaveBeenCalled();
  expect(onConditionUpdate).toHaveBeenCalled();
  visibility(true);
  frame(900);
  expect(render).toHaveBeenCalledOnce();
  controller.dispose();
  expect(container.children).toHaveLength(0);
  expect(labelsContainer.children).toHaveLength(0);
  expect(cancelAnimationFrame).toHaveBeenCalled();
});

it.each(["ACT-014", "ACT-012"] as const)(
  "monta %s con piezas, etiquetas, rayos X y simulación independientes",
  (modelRef) => {
    const { container, labelsContainer, onConditionUpdate, frame } = setupScene();
    const motor = modelRef === "ACT-012";
    const selected = vi.fn();
    const controller = mountPump3DScene({
      modelRef,
      container,
      labelsContainer,
      onConditionUpdate,
      onSelectPart: selected,
    });
    const [scene] = render.mock.calls[0]!;
    const meshes: THREE.Mesh[] = [];
    scene.traverse((node) => {
      if (node instanceof THREE.Mesh) meshes.push(node);
    });
    const parts = new Set(meshes.map((m) => m.userData["partId"]));
    expect(parts).toEqual(new Set(models[modelRef].parts));
    expect(parts.size).toBe(motor ? 6 : 10);
    expect(parts.has("motor")).toBe(motor);
    expect(parts.has("rodamiento")).toBe(!motor);
    expect(labelsContainer.textContent).toContain(modelRef);
    expect(labelsContainer.textContent).not.toContain(motor ? "ACT-014" : "ACT-012");
    expect(!!labelsContainer.querySelector(".is-fault")).toBe(!motor);
    const label = labelsContainer.querySelector<HTMLButtonElement>(".is-active")!;
    label.click();
    expect(selected).toHaveBeenCalledWith(models[modelRef].primary);
    const casing = meshes.find(
      (m) =>
        m.userData["partId"] === (motor ? "motor" : "carcasa") &&
        !Array.isArray(m.material) &&
        m.material.transparent,
    );
    expect(casing).toBeTruthy();
    controller.setXray(false);
    expect((casing!.material as THREE.Material).transparent).toBe(false);
    controller.setDrive(true, 3500);
    let time = 0;
    const run = (steps: number) => {
      for (let i = 0; i < steps; i++) frame((time += 100));
    };
    run(50);
    const flow = scene.children.find((node) => node instanceof THREE.Points)!;
    expect(flow.visible).toBe(!motor);
    const { vib } = onConditionUpdate.mock.calls.at(-1)![0];
    if (motor) expect(vib).toBeLessThan(2);
    else expect(vib).toBeGreaterThan(7);
    controller.setExploded(true);
    run(35);
    expect(flow.visible).toBe(false);
    const helper = scene.children.find(
      (obj) => obj instanceof THREE.Box3Helper,
    ) as THREE.Box3Helper;
    for (const id of models[modelRef].parts) {
      controller.selectPart(id, { focus: true });
      run(1);
      expect(helper.box.isEmpty()).toBe(false);
      for (const mesh of meshes.filter((m) => m.userData["partId"] === id)) {
        expect(helper.box.containsBox(new THREE.Box3().setFromObject(mesh))).toBe(true);
      }
    }
    controller.setDrive(false, 3500);
    run(80);
    expect(onConditionUpdate.mock.calls.at(-1)![0].vib).toBe(0);
    controller.dispose();
    expect(container.childElementCount).toBe(0);
    expect(labelsContainer.childElementCount).toBe(0);
  },
);
