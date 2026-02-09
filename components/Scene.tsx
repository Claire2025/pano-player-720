import React, { useEffect } from 'react';
import { useThree, useLoader } from '@react-three/fiber';
import * as THREE from 'three';

// Fix for TypeScript not recognizing R3F intrinsic elements
// Augment React's JSX namespace which is required for newer React/TypeScript versions
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      mesh: any;
      sphereGeometry: any;
      meshBasicMaterial: any;
    }
  }
}

// Augment global JSX namespace as a fallback
declare global {
  namespace JSX {
    interface IntrinsicElements {
      mesh: any;
      sphereGeometry: any;
      meshBasicMaterial: any;
    }
  }
}

interface SceneProps {
  imageSrc: string;
}

export const Scene: React.FC<SceneProps> = ({ imageSrc }) => {
  const { camera, gl } = useThree();
  
  // Load texture. This hook suspends the component until loaded.
  const texture = useLoader(THREE.TextureLoader, imageSrc);

  useEffect(() => {
    // Basic setup ensuring optimal rendering
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    
    // Cleanup texture memory when imageSrc changes
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <mesh scale={[-1, 1, 1]}> {/* Invert X scale to put texture on inside of sphere */}
      <sphereGeometry args={[500, 60, 40]} /> {/* Large radius, high segment count for smoothness */}
      <meshBasicMaterial 
        map={texture} 
        side={THREE.BackSide} // Render on the inside
        toneMapped={false} // Preserve original colors
      />
    </mesh>
  );
};