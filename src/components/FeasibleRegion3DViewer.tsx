import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { LPProblem, SimplexTableau } from '../types';
import { formatNum } from '../utils/simplexEngine';
import { MathView } from './MathView';
import {
  RotateCcw,
  Play,
  Pause,
  Box,
  Layers,
  Sparkles,
  Maximize2,
  Sliders,
  Info
} from 'lucide-react';

interface Props {
  problem: LPProblem;
  tableau: SimplexTableau;
}

interface Vertex3D {
  x: number;
  y: number;
  z: number;
  isOptimal?: boolean;
}

export const FeasibleRegion3DViewer: React.FC<Props> = ({ problem, tableau }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showIsoplane, setShowIsoplane] = useState(true);
  const [showGradVector, setShowGradVector] = useState(true);
  const [showAxes, setShowAxes] = useState(true);

  // 3D Parameters (support 3 variables x1, x2, x3)
  const [c1, setC1] = useState(problem.variables[0]?.c || 40);
  const [c2, setC2] = useState(problem.variables[1]?.c || 30);
  const [c3, setC3] = useState(problem.variables[2]?.c || 25);

  const [b1, setB1] = useState(problem.constraints[0]?.rhs || 60);
  const [b2, setB2] = useState(problem.constraints[1]?.rhs || 80);
  const [b3, setB3] = useState(problem.constraints[2]?.rhs || 45);

  // 3D Model coefficients
  // (1) 2 x1 + 1 x2 + 1 x3 <= b1 (设备工时)
  // (2) 1 x1 + 2 x2 + 1 x3 <= b2 (高级技术)
  // (3) 0.5 x1 + 0.5 x2 + 1.5 x3 <= b3 (原料配给)
  const constrs = useMemo(() => [
    { name: '设备加工工时 (A)', coeffs: [2, 1, 1], rhs: b1 },
    { name: '技术装配工时 (B)', coeffs: [1, 2, 1], rhs: b2 },
    { name: '特种原料配额 (C)', coeffs: [0.5, 0.5, 1.5], rhs: b3 }
  ], [b1, b2, b3]);

  // Compute 3D Vertices by finding intersection of all bounding half-spaces
  const { vertices3D, optimalVertex, maxZVal, maxCoord } = useMemo(() => {
    const planes = [
      // x >= 0, y >= 0, z >= 0
      { a: -1, b: 0, c: 0, d: 0 },
      { a: 0, b: -1, c: 0, d: 0 },
      { a: 0, b: 0, c: -1, d: 0 },
      // Constraints: a1 x + a2 y + a3 z <= b -> a1 x + a2 y + a3 z - b <= 0
      ...constrs.map(con => ({
        a: con.coeffs[0],
        b: con.coeffs[1],
        c: con.coeffs[2],
        d: -con.rhs
      }))
    ];

    const rawVertices: Vertex3D[] = [];
    const eps = 1e-4;

    // Intersect all triplets of planes
    for (let i = 0; i < planes.length; i++) {
      for (let j = i + 1; j < planes.length; j++) {
        for (let k = j + 1; k < planes.length; k++) {
          const p1 = planes[i];
          const p2 = planes[j];
          const p3 = planes[k];

          // Solve linear system:
          // [a1 b1 c1] [x] = [-d1]
          // [a2 b2 c2] [y] = [-d2]
          // [a3 b3 c3] [z] = [-d3]
          const det =
            p1.a * (p2.b * p3.c - p2.c * p3.b) -
            p1.b * (p2.a * p3.c - p2.c * p3.a) +
            p1.c * (p2.a * p3.b - p2.b * p3.a);

          if (Math.abs(det) < 1e-6) continue;

          const invDet = 1 / det;
          const r1 = -p1.d;
          const r2 = -p2.d;
          const r3 = -p3.d;

          const x = (r1 * (p2.b * p3.c - p2.c * p3.b) - p1.b * (r2 * p3.c - p2.c * r3) + p1.c * (r2 * p3.b - p2.b * r3)) * invDet;
          const y = (p1.a * (r2 * p3.c - p2.c * r3) - r1 * (p2.a * p3.c - p2.c * p3.a) + p1.c * (p2.a * r3 - r2 * p3.a)) * invDet;
          const z = (p1.a * (p2.b * r3 - r2 * p3.b) - p1.b * (p2.a * r3 - r2 * p3.a) + r1 * (p2.a * p3.b - p2.b * p3.a)) * invDet;

          // Check if within all half spaces
          if (x < -eps || y < -eps || z < -eps) continue;

          let feasible = true;
          for (const plane of planes) {
            if (plane.a * x + plane.b * y + plane.c * z + plane.d > eps) {
              feasible = false;
              break;
            }
          }

          if (feasible) {
            // Avoid duplicates
            const isDup = rawVertices.some(v =>
              Math.hypot(v.x - x, v.y - y, v.z - z) < 1e-2
            );
            if (!isDup) {
              rawVertices.push({
                x: Number(x.toFixed(4)),
                y: Number(y.toFixed(4)),
                z: Number(z.toFixed(4))
              });
            }
          }
        }
      }
    }

    // Find optimal vertex maximizing z = c1*x + c2*y + c3*z
    let bestZ = -Infinity;
    let bestIdx = 0;
    rawVertices.forEach((v, idx) => {
      const val = c1 * v.x + c2 * v.y + c3 * v.z;
      if (val > bestZ) {
        bestZ = val;
        bestIdx = idx;
      }
    });

    if (rawVertices[bestIdx]) {
      rawVertices[bestIdx].isOptimal = true;
    }

    let maxCoordVal = 10;
    rawVertices.forEach(v => {
      maxCoordVal = Math.max(maxCoordVal, v.x, v.y, v.z);
    });

    return {
      vertices3D: rawVertices,
      optimalVertex: rawVertices[bestIdx] || { x: 0, y: 0, z: 0 },
      maxZVal: bestZ > -Infinity ? bestZ : 0,
      maxCoord: maxCoordVal * 1.15
    };
  }, [constrs, c1, c2, c3]);

  // Three.js Render Scene Ref
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Mouse Orbit Drag Handling
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 440;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(38, 30, 48);
    camera.lookAt(0, 5, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight1.position.set(40, 60, 40);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x3b82f6, 0.4);
    dirLight2.position.set(-30, -20, -30);
    scene.add(dirLight2);

    // Root Group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);
    groupRef.current = rootGroup;

    // Floor Grid
    const grid = new THREE.GridHelper(50, 20, 0x94a3b8, 0xe2e8f0);
    grid.position.y = 0;
    rootGroup.add(grid);

    // Animation Loop
    let angle = 0;
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      if (autoRotate && !isDraggingRef.current) {
        angle += 0.004;
        camera.position.x = 45 * Math.sin(angle);
        camera.position.z = 45 * Math.cos(angle);
        camera.lookAt(0, 8, 0);
      }
      renderer.render(scene, camera);
    };
    animate();

    // Mouse Drag Listeners
    const onMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const deltaX = e.clientX - previousMousePositionRef.current.x;
      const deltaY = e.clientY - previousMousePositionRef.current.y;

      if (rootGroup) {
        rootGroup.rotation.y += deltaX * 0.008;
        rootGroup.rotation.x += deltaY * 0.008;
      }
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDraggingRef.current = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current) return;
      cameraRef.current.position.multiplyScalar(e.deltaY > 0 ? 1.08 : 0.92);
      cameraRef.current.position.clampLength(15, 120);
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    domElement.addEventListener('wheel', onWheel, { passive: false });

    // Handle Resize
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Update Geometry whenever parameters or vertices change
  useEffect(() => {
    const rootGroup = groupRef.current;
    if (!rootGroup) return;

    // Clear dynamic children
    while (rootGroup.children.length > 1) {
      rootGroup.remove(rootGroup.children[1]);
    }

    if (vertices3D.length < 4) return;

    const scale = 30 / (maxCoord || 1);

    // 1. Draw 3D Axes
    if (showAxes) {
      const axesGroup = new THREE.Group();

      const axisLength = 32;
      const xMat = new THREE.LineBasicMaterial({ color: 0xef4444, linewidth: 2 });
      const yMat = new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 2 });
      const zMat = new THREE.LineBasicMaterial({ color: 0x3b82f6, linewidth: 2 });

      // X1 Axis (X in 3D)
      const xGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(axisLength, 0, 0)]);
      axesGroup.add(new THREE.Line(xGeo, xMat));

      // X2 Axis (Z in 3D for horizontal layout)
      const zGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, axisLength)]);
      axesGroup.add(new THREE.Line(zGeo, zMat));

      // X3 Axis (Y in 3D for vertical height)
      const yGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, axisLength, 0)]);
      axesGroup.add(new THREE.Line(yGeo, yMat));

      rootGroup.add(axesGroup);
    }

    // 2. Build 3D Convex Polyhedron Mesh
    const points3D = vertices3D.map(v => new THREE.Vector3(v.x * scale, v.z * scale, v.y * scale));

    // Construct 3D Hull faces using simple fan triangulation from centroid or convex hull
    const center = new THREE.Vector3();
    points3D.forEach(p => center.add(p));
    center.divideScalar(points3D.length);

    // Create Polyhedron Mesh
    const polyGeo = new THREE.BufferGeometry();
    const posArray: number[] = [];

    // Triangulate between points
    for (let i = 0; i < points3D.length; i++) {
      for (let j = i + 1; j < points3D.length; j++) {
        for (let k = j + 1; k < points3D.length; k++) {
          const p1 = points3D[i];
          const p2 = points3D[j];
          const p3 = points3D[k];

          // Face normal
          const vA = new THREE.Vector3().subVectors(p2, p1);
          const vB = new THREE.Vector3().subVectors(p3, p1);
          const normal = new THREE.Vector3().crossVectors(vA, vB).normalize();

          // Check if all other points lie on one side of this plane
          let allOnOneSide = true;
          let sideSign = 0;
          for (let m = 0; m < points3D.length; m++) {
            if (m === i || m === j || m === k) continue;
            const diff = new THREE.Vector3().subVectors(points3D[m], p1);
            const dot = diff.dot(normal);
            if (Math.abs(dot) > 1e-2) {
              const sign = dot > 0 ? 1 : -1;
              if (sideSign === 0) sideSign = sign;
              else if (sideSign !== sign) {
                allOnOneSide = false;
                break;
              }
            }
          }

          if (allOnOneSide && sideSign !== 0) {
            // Add triangle in outward normal orientation
            if (sideSign > 0) {
              posArray.push(p1.x, p1.y, p1.z, p3.x, p3.y, p3.z, p2.x, p2.y, p2.z);
            } else {
              posArray.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
            }
          }
        }
      }
    }

    if (posArray.length > 0) {
      polyGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArray, 3));
      polyGeo.computeVertexNormals();

      const polyMat = new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        transparent: true,
        opacity: 0.35,
        roughness: 0.2,
        metalness: 0.1,
        clearcoat: 0.6,
        side: THREE.DoubleSide
      });

      const polyMesh = new THREE.Mesh(polyGeo, polyMat);
      rootGroup.add(polyMesh);

      // Wireframe
      const wireframeMat = new THREE.MeshBasicMaterial({
        color: 0x1d4ed8,
        wireframe: true,
        transparent: true,
        opacity: 0.5
      });
      const wireframeMesh = new THREE.Mesh(polyGeo, wireframeMat);
      rootGroup.add(wireframeMesh);
    }

    // 3. Draw Vertices as Spheres
    vertices3D.forEach(v => {
      const isOpt = v.isOptimal;
      const sphereGeo = new THREE.SphereGeometry(isOpt ? 0.9 : 0.45, 16, 16);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: isOpt ? 0xef4444 : 0x475569,
        emissive: isOpt ? 0x991b1b : 0x000000,
        roughness: 0.3
      });

      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      sphereMesh.position.set(v.x * scale, v.z * scale, v.y * scale);
      rootGroup.add(sphereMesh);
    });

    // 4. Optimal Isoprofit Plane: c1*x + c2*y + c3*z = z*
    if (showIsoplane && optimalVertex) {
      const optPos = new THREE.Vector3(
        optimalVertex.x * scale,
        optimalVertex.z * scale,
        optimalVertex.y * scale
      );

      // Plane geometry centered at optPos
      const planeGeo = new THREE.PlaneGeometry(18, 18);
      const planeMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide
      });

      const planeMesh = new THREE.Mesh(planeGeo, planeMat);
      planeMesh.position.copy(optPos);

      // Orient plane normal to (c1, c3, c2)
      const planeNormal = new THREE.Vector3(c1, c3, c2).normalize();
      planeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), planeNormal);
      rootGroup.add(planeMesh);
    }

    // 5. 3D Gradient Vector Arrow ∇z = (c1, c2, c3)
    if (showGradVector && optimalVertex) {
      const optPos = new THREE.Vector3(
        optimalVertex.x * scale,
        optimalVertex.z * scale,
        optimalVertex.y * scale
      );
      const gradDir = new THREE.Vector3(c1, c3, c2).normalize();
      const arrowLength = 9;

      const arrowHelper = new THREE.ArrowHelper(
        gradDir,
        optPos,
        arrowLength,
        0xd97706,
        2.2,
        1.2
      );
      rootGroup.add(arrowHelper);
    }

  }, [vertices3D, optimalVertex, maxCoord, showIsoplane, showGradVector, showAxes, c1, c2, c3]);

  const resetCamera = () => {
    if (!cameraRef.current || !groupRef.current) return;
    cameraRef.current.position.set(38, 30, 48);
    cameraRef.current.lookAt(0, 5, 0);
    groupRef.current.rotation.set(0, 0, 0);
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                3D 空间几何
              </span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                WebGL 3D 凸多面体可行域与等值平面空间切触
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              基于 WebGL / Three.js 实时渲染三维决策空间 ℝ³ 凸多面体可行域。支持 360° 拖动旋转、缩放，观察目标函数等值超平面 <MathView math="c_1 x_1 + c_2 x_2 + c_3 x_3 = z^*" /> 与极值顶点的空间切触和法向量 <MathView math="\vec{\nabla z}" />。
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: 3D Canvas + Sliders */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* 3D WebGL Canvas Viewport */}
        <div className="xl:col-span-7 bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col">
          {/* Viewport Toolbar */}
          <div className="w-full flex items-center justify-between pb-2.5 mb-2 border-b border-slate-100 text-xs">
            <div className="flex items-center gap-3 text-slate-700">
              <button
                onClick={() => setAutoRotate(!autoRotate)}
                className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-colors ${
                  autoRotate ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{autoRotate ? '暂停自转' : '自动自转'}</span>
              </button>

              <button
                onClick={resetCamera}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs flex items-center gap-1 transition-colors"
                title="重置视角"
              >
                <RotateCcw className="w-3 h-3" />
                <span>重置视角</span>
              </button>

              <label className="flex items-center gap-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showIsoplane}
                  onChange={e => setShowIsoplane(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-[11px]">等值平面</span>
              </label>

              <label className="flex items-center gap-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showGradVector}
                  onChange={e => setShowGradVector(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-[11px]">法向量 ∇z</span>
              </label>
            </div>

            <div className="text-[11px] text-slate-400 font-mono">
              顶点数: {vertices3D.length} 个
            </div>
          </div>

          {/* Three.js Canvas Container */}
          <div
            ref={containerRef}
            className="relative w-full h-[400px] bg-slate-50/80 rounded-xl overflow-hidden border border-slate-200 cursor-grab active:cursor-grabbing"
          />

          {/* Bottom Optimal Status */}
          <div className="w-full flex items-center justify-between pt-2.5 mt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="text-[11px] text-slate-700">
                3D 最优极值顶点 $x^* = ({formatNum(optimalVertex.x, 1)}, {formatNum(optimalVertex.y, 1)}, {formatNum(optimalVertex.z, 1)})$
              </span>
            </div>
            <div className="font-bold text-blue-700 font-mono text-xs bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              最优值 $z^* = {formatNum(maxZVal, 2)}$
            </div>
          </div>
        </div>

        {/* 3D Parameters Controls */}
        <div className="xl:col-span-5 space-y-3">
          {/* Value Coefficients (c1, c2, c3) */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Sliders className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                3D 目标价值系数 $c_1, c_2, c_3$ 旋转等值平面
              </h3>
            </div>
            <div className="mt-3 space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium text-[11px]">$c_1$ (产品1单利 / X轴):</span>
                  <span className="font-bold font-mono text-red-600 text-xs">{c1}</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  value={c1}
                  onChange={e => setC1(Number(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-red-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium text-[11px]">$c_2$ (产品2单利 / Y轴):</span>
                  <span className="font-bold font-mono text-blue-600 text-xs">{c2}</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  value={c2}
                  onChange={e => setC2(Number(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium text-[11px]">$c_3$ (产品3单利 / Z高):</span>
                  <span className="font-bold font-mono text-emerald-600 text-xs">{c3}</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  value={c3}
                  onChange={e => setC3(Number(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Right-hand side (b1, b2, b3) Resource Limit Sliders */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Maximize2 className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                3D 资源限量 $b_i$ 平移约束包络面
              </h3>
            </div>
            <div className="mt-3 space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium text-[11px]">$b_1$ ({constrs[0].name}):</span>
                  <span className="font-bold font-mono text-slate-900 text-xs">{b1}</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="120"
                  value={b1}
                  onChange={e => setB1(Number(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium text-[11px]">$b_2$ ({constrs[1].name}):</span>
                  <span className="font-bold font-mono text-slate-900 text-xs">{b2}</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="140"
                  value={b2}
                  onChange={e => setB2(Number(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium text-[11px]">$b_3$ ({constrs[2].name}):</span>
                  <span className="font-bold font-mono text-slate-900 text-xs">{b3}</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="100"
                  value={b3}
                  onChange={e => setB3(Number(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                />
              </div>
            </div>
          </div>

          {/* 3D Model Mathematical Spec */}
          <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-xs text-slate-700 space-y-1.5">
            <span className="font-bold text-slate-900 block text-[11px] uppercase tracking-wider">
              3D 空间数学模型形式:
            </span>
            <div className="font-mono text-[11px] bg-white p-2 rounded border border-slate-200 text-slate-800 space-y-0.5">
              <div>$\max z = {c1} x_1 + {c2} x_2 + {c3} x_3$</div>
              <div className="text-slate-500 text-[10px]">s.t. 2 x₁ + 1 x₂ + 1 x₃ ≤ {b1} (加工工时)</div>
              <div className="text-slate-500 text-[10px]">&nbsp;&nbsp;&nbsp;&nbsp;1 x₁ + 2 x₂ + 1 x₃ ≤ {b2} (技术装配)</div>
              <div className="text-slate-500 text-[10px]">&nbsp;&nbsp;&nbsp;&nbsp;0.5 x₁ + 0.5 x₂ + 1.5 x₃ ≤ {b3} (特种原料)</div>
              <div className="text-slate-500 text-[10px]">&nbsp;&nbsp;&nbsp;&nbsp;x₁, x₂, x₃ ≥ 0</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
