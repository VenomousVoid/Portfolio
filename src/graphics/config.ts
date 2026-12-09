import type { GraphPhysicsConfig } from './GraphPhysics';

export interface FluidConfig extends GraphPhysicsConfig {
  threshold: number;
  edgeSoftness: number;
  specularIntensity: number;
}

export const DEFAULT_FLUID_CONFIG: FluidConfig = {
  clusterCount: 18,
  nodesPerCluster: 8,
  nodeSize: 25,
  edgeThickness: 15,
  cursorRepelStrength: 1500,
  cursorRadius: 200,
  mutualRepelStrength: 130,
  edgeSpringStiffness: 13,
  damping: 4,
  threshold: 0.5,
  edgeSoftness: 0.005,
  specularIntensity: 1.25,
};
