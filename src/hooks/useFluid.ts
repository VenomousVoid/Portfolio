import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { FluidSimulation, type FluidConfig } from '../graphics/FluidSimulation';

export function useFluid(
  containerRef: RefObject<HTMLElement | null>,
  config: FluidConfig
) {
  const simulationRef = useRef<FluidSimulation | null>(null);
  const initialConfigRef = useRef<FluidConfig>(config);
  initialConfigRef.current = config;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const sim = new FluidSimulation(container, initialConfigRef.current);
    simulationRef.current = sim;

    return () => {
      sim.dispose();
      simulationRef.current = null;
    };
  }, [containerRef]);

  useEffect(() => {
    simulationRef.current?.updateConfig(config);
  }, [
    config.clusterCount,
    config.nodesPerCluster,
    config.nodeSize,
    config.edgeThickness,
    config.cursorRepelStrength,
    config.cursorRadius,
    config.mutualRepelStrength,
    config.edgeSpringStiffness,
    config.damping,
    config.threshold,
    config.edgeSoftness,
    config.specularIntensity,
  ]);

  const resetGraph = useCallback(() => {
    simulationRef.current?.resetGraph();
  }, []);

  const triggerShockwave = useCallback((x?: number, y?: number) => {
    simulationRef.current?.triggerShockwave(x, y);
  }, []);

  const refreshAvoidRects = useCallback(() => {
    simulationRef.current?.requestAvoidRectsRefresh();
  }, []);

  return { resetGraph, triggerShockwave, refreshAvoidRects };
}
