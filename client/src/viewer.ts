import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { SceneDsl } from "@sim/shared";

const colorByType: Record<string, number> = {
  workbench: 0x2563eb,
  fixture: 0xea580c,
  wall: 0x6b7280
};

export class SimViewer {
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly root = new THREE.Group();

  constructor(private readonly container: HTMLElement) {
    this.scene.background = new THREE.Color("#111827");
    this.camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 100);
    this.camera.position.set(4, 4, 4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0, 0.8);
    this.controls.update();

    this.scene.add(this.root);
    this.scene.add(new THREE.GridHelper(20, 20));

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(6, 5, 8);
    this.scene.add(ambient, directional);

    window.addEventListener("resize", () => this.onResize());
    this.render();
  }

  setScene(sceneDsl: SceneDsl) {
    this.root.clear();

    for (const obj of sceneDsl.objects) {
      const geom = new THREE.BoxGeometry(obj.dims.x, obj.dims.y, obj.dims.z);
      const mat = new THREE.MeshStandardMaterial({ color: colorByType[obj.type] ?? 0x94a3b8 });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(obj.pose.x, obj.pose.y, obj.pose.z);
      mesh.rotation.z = obj.pose.yaw;
      this.root.add(mesh);
    }
  }

  private onResize() {
    const { clientWidth, clientHeight } = this.container;
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(clientWidth, clientHeight);
  }

  private render = () => {
    requestAnimationFrame(this.render);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };
}
