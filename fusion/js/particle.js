/**
 * 单个粒子的行为：在「树形」「散开」「聚焦」三种目标位置之间插值。
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { camera, mainGroup, clock } from './scene.js';
import { damp } from './utils.js';

/**
 * 复用的临时对象。
 * 原来的实现每个粒子每帧都 `new THREE.Vector3(s,s,s)`，FOCUS 模式下还要再
 * `new THREE.Matrix4().invert()` —— 3500 个粒子 × 60fps 就是每秒二十多万个
 * 一次性对象，GC 压力全浪费在这上面了。
 */
const _tmpScale = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();
const _invMatrix = new THREE.Matrix4();

/** FOCUS 模式下被选中照片飞到的位置（世界坐标）。 */
const FOCUS_WORLD_POS = new THREE.Vector3(0, 2, 35);

export const particleSystem = [];

/** 所有 InstancedMesh，每帧统一置一次 needsUpdate。 */
export const instancedMeshes = [];

export function registerInstancedMesh(mesh) {
    instancedMeshes.push(mesh);
    return mesh;
}

export class Particle {
    /**
     * @param {THREE.Object3D} mesh
     *   照片是真正在场景图里的 Group；装饰物和金尘则是**游离的 Object3D**
     *   —— 它不进场景图，只当一个持久的变换容器（位置 / 旋转 / 缩放），
     *   每帧把合成好的矩阵写进对应 InstancedMesh 的第 index 个实例。
     *   这样 3500 个粒子从 3500 次 draw call 压缩到 6 次。
     * @param {{mesh: THREE.InstancedMesh, index: number} | null} instanced
     */
    constructor(mesh, type, isDust = false, instanced = null) {
        this.mesh = mesh;
        this.type = type;
        this.isDust = isDust;
        this.instanced = instanced;

        this.posTree = new THREE.Vector3();
        this.posScatter = new THREE.Vector3();
        this.baseScale = mesh.scale.x;

        const speedMult = type === 'PHOTO' ? 0.3 : 2.0;
        this.spinSpeed = new THREE.Vector3(
            (Math.random() - 0.5) * speedMult,
            (Math.random() - 0.5) * speedMult,
            (Math.random() - 0.5) * speedMult
        );

        this.phase = Math.random() * Math.PI * 2;
        this.response = .65 + Math.random()*1.55;
        this.velocity = new THREE.Vector3();
        this.drift = new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5);
        this.calculatePositions();
    }

    calculatePositions() {
        this.randomizeScatterPosition(this.isDust ? 12 : 8, this.isDust ? 20 : 12);

        if (this.type === 'PHOTO') {
            // 照片的树形位置由 photos.js 的 updatePhotoLayout() 统一排布
            this.posTree.set(0, 0, 0);
            return;
        }

        const h = CONFIG.particles.treeHeight;
        let t = Math.pow(Math.random(), 0.8);
        const y = t * h - h / 2;

        const rMax = Math.max(CONFIG.particles.treeRadius * (1.0 - t), 0.5);
        const angle = t * 50 * Math.PI + Math.random() * Math.PI;
        const r = rMax * (0.8 + Math.random() * 0.4);

        this.posTree.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    }

    /** 在一个球壳里均匀取点，作为散开时的位置。 */
    randomizeScatterPosition(minR, spread) {
        // Independent positions throughout a volume, not concentric shells.
        const theta = Math.random()*Math.PI*2;
        const z = Math.random()*2-1;
        const radial = Math.sqrt(1-z*z);
        const r = (this.type === 'PHOTO' ? 23 : 52)*Math.cbrt(Math.random());
        this.posScatter.set(r*radial*Math.cos(theta),r*z,r*radial*Math.sin(theta));
    }

    update(dt, mode, focusTargetMesh) {
        const isFocused = mode === 'FOCUS' && this.mesh === focusTargetMesh;

        let target;
        if (isFocused) {
            // 把世界坐标换算回 mainGroup 的局部坐标，这样树怎么转照片都停在镜头前
            _invMatrix.copy(mainGroup.matrixWorld).invert();
            target = _tmpTarget.copy(FOCUS_WORLD_POS).applyMatrix4(_invMatrix);
        } else if (mode === 'SCATTER' || mode === 'FOCUS') {
            target = _tmpTarget.copy(this.posScatter).addScaledVector(this.drift, Math.sin(clock.elapsedTime*.24+this.phase)*1.4);
        } else {
            target = this.posTree;
        }

        if (isFocused) {
            this.mesh.position.lerp(target, damp(5, dt));
            this.velocity.set(0,0,0);
        } else {
            const rate = mode === 'TREE' ? 3.4 : this.response;
            const step = Math.min(dt,.05);
            this.velocity.x += (target.x-this.mesh.position.x)*rate*rate*step;
            this.velocity.y += (target.y-this.mesh.position.y)*rate*rate*step;
            this.velocity.z += (target.z-this.mesh.position.z)*rate*rate*step;
            this.velocity.multiplyScalar(Math.exp(-2*rate*step));
            this.mesh.position.addScaledVector(this.velocity,step);
        }

        if (mode === 'SCATTER') {
            this.mesh.rotation.x += this.spinSpeed.x * dt;
            this.mesh.rotation.y += this.spinSpeed.y * dt;
            this.mesh.rotation.z += this.spinSpeed.z * dt;
        } else if (mode === 'TREE') {
            if (this.type === 'PHOTO') {
                this.mesh.lookAt(0, this.mesh.position.y, 0);
                this.mesh.rotateY(Math.PI);
            } else {
                const k = damp(1.0, dt);
                this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0, k);
                this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, 0, k);
                this.mesh.rotation.y += 0.5 * dt;
            }
        }

        if (isFocused) this.mesh.lookAt(camera.position);

        this.mesh.scale.lerp(_tmpScale.setScalar(this.targetScale(mode, isFocused)), damp(4, dt));

        if (this.instanced) {
            this.mesh.updateMatrix();
            this.instanced.mesh.setMatrixAt(this.instanced.index, this.mesh.matrix);
        }
    }

    targetScale(mode, isFocused) {
        if (this.isDust) {
            // 金尘只在散开时出现，聚成树时缩到 0 藏起来
            if (mode === 'TREE') return 0;
            return this.baseScale * (0.55 + 0.42 * Math.sin(clock.elapsedTime * 1.8 + this.phase));
        }
        if (mode === 'SCATTER' && this.type === 'PHOTO') return this.baseScale * 2.5;
        if (mode === 'FOCUS') return isFocused ? 4.5 : this.baseScale * (this.type === 'PHOTO' ? .8 : .20);
        if (mode === 'SCATTER' && this.type !== 'PHOTO') return this.baseScale * (.12 + .24*(.5+.5*Math.sin(this.phase)));
        return this.baseScale;
    }
}

/** 每帧更新全部粒子，最后统一提交实例矩阵。 */
export function updateParticles(dt, mode, focusTarget) {
    for (const p of particleSystem) p.update(dt, mode, focusTarget);
    for (const m of instancedMeshes) m.instanceMatrix.needsUpdate = true;
}
