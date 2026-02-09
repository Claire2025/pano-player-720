import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Html, useProgress } from '@react-three/drei';
import { Scene } from './Scene';

interface ViewerProps {
  imageSrc: string;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  onCanvasRef?: (canvas: HTMLCanvasElement) => void;
}

function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="flex flex-col items-center">
        <div className="text-white text-xl font-bold mb-2">{progress.toFixed(0)}%</div>
        <div className="w-32 h-1 bg-gray-700 rounded-full overflow-hidden">
          <div 
            className="h-full bg-blue-500 transition-all duration-200"
            style={{ width: `${progress}%` }} 
          />
        </div>
        <p className="text-gray-400 text-xs mt-2">Loading Texture...</p>
      </div>
    </Html>
  );
}

export const Viewer: React.FC<ViewerProps> = ({ 
  imageSrc,
  autoRotate = false,
  autoRotateSpeed = 2.0,
  onCanvasRef
}) => {
  return (
    <div className="w-full h-full">
      <Canvas 
        camera={{ position: [0, 0, 0.1], fov: 75 }}
        onCreated={({ gl }) => {
          if (onCanvasRef) {
            onCanvasRef(gl.domElement);
          }
        }}
      >
        <Suspense fallback={<Loader />}>
          <Scene imageSrc={imageSrc} />
        </Suspense>
        <OrbitControls 
          enableZoom={true} 
          enablePan={false} 
          enableDamping={true} 
          dampingFactor={0.05}
          rotateSpeed={-0.5} // Negative to make drag direction intuitive for "looking around"
          zoomSpeed={1.2}
          autoRotate={autoRotate}
          autoRotateSpeed={autoRotateSpeed}
          minDistance={0.1} // Prevent zooming too far out inside sphere? Actually we want to stay inside.
          maxDistance={100} // Effectively no limit, but we use reverse logic for inside-out view
        />
      </Canvas>
    </div>
  );
};