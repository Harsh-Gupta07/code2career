import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Director } from './director';
import { loadCast, type Cast } from './people';

let cast: Cast | undefined;
/** The people are fetched with the 3D code; the film starts once they are in. */
export const castReady = loadCast(import.meta.env.BASE_URL).then((c) => {
  cast = c;
});

// Phones get a lighter frame: fewer pixels and a cheaper shadow filter
const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;

export type StoryDrive = { p: number; kick: () => void };

function Film({ drive, still, onReady }: { drive: MutableRefObject<StoryDrive>; still: boolean; onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const director = useMemo(() => new Director(cast!), []);
  const shown = useRef(-1);
  const ready = useRef(false);

  useEffect(() => {
    let env: THREE.WebGLRenderTarget | undefined;
    const build = () => {
      env?.dispose();
      const pmrem = new THREE.PMREMGenerator(gl);
      env = pmrem.fromScene(new RoomEnvironment(), 0.04);
      pmrem.dispose();
      director.scene.environment = env.texture;
      invalidate();
    };
    build();
    director.scene.environmentIntensity = 0.22;
    // Hidden props (pin, letter) compile now, not mid-scroll
    gl.compile(director.scene, director.camera);
    // Android drops the context under memory pressure; redraw when it returns
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextrestored', build);
    drive.current.kick = invalidate;
    return () => {
      canvas.removeEventListener('webglcontextrestored', build);
      drive.current.kick = () => {};
      env?.dispose();
    };
  }, [director, drive, gl, invalidate]);

  // Render on demand: ease toward the scroll position, stop when settled
  useFrame((_, dt) => {
    const target = drive.current.p;
    const from = shown.current < 0 || still ? target : shown.current;
    const next = from + (target - from) * (1 - Math.exp(-Math.min(dt, 0.05) * 11));
    shown.current = Math.abs(target - next) < 0.00004 ? target : next;
    director.update(shown.current, size.width, size.height);
    gl.render(director.scene, director.camera);
    if (shown.current !== target) invalidate();
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
  }, 1);
  return null;
}

export default function StoryCanvas(props: { drive: MutableRefObject<StoryDrive>; still: boolean; onReady: () => void }) {
  return (
    <Canvas
      frameloop="demand"
      shadows={phone ? 'percentage' : 'soft'}
      dpr={[1, phone ? 1.5 : 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.98 }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden="true"
    >
      <Film {...props} />
    </Canvas>
  );
}
