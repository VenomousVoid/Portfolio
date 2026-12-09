import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { type FluidConfig } from '../graphics/FluidSimulation';

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (value: number) => void;
}

function SliderRow({
  id,
  label,
  value,
  min,
  max,
  step,
  format = (v) => v.toFixed(2),
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <label htmlFor={id} className="text-[#b8bec9] font-medium whitespace-nowrap truncate">
          {label}
        </label>
        <span className="font-mono-code text-[#e6eaf0] tabular-nums shrink-0">
          {format(value)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="fluid-slider focus-visible:ring-1 focus-visible:ring-[#7CFF3A]"
      />
    </div>
  );
}

interface DebugControlsProps {
  config: FluidConfig;
  isOpen: boolean;
  onToggleOpen: () => void;
  onUpdateField: <K extends keyof FluidConfig>(key: K, value: FluidConfig[K]) => void;
  onReset: () => void;
}

export function DebugControls({
  config,
  isOpen,
  onToggleOpen,
  onUpdateField,
  onReset,
}: DebugControlsProps) {
  return (
    <aside
      data-fluid-avoid
      aria-label="Venom graph simulation controls"
      className="fixed bottom-4 right-4 z-40 w-[348px] max-w-[calc(100vw-2rem)] rounded-xl border border-white/10 bg-[#111216]/96 text-[#e4e6eb] shadow-2xl"
    >
      <div className="flex items-center justify-between px-3.5 py-2">
        <button
          type="button"
          onClick={onToggleOpen}
          className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#e4e6eb] hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7CFF3A] rounded"
          aria-expanded={isOpen}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#7CFF3A]" aria-hidden="true" />
          <span>Graph Controls</span>
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#8a919e]" aria-hidden="true" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-[#8a919e]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Reset parameters"
          aria-label="Reset graph parameters"
          className="p-1.5 rounded-md text-[#8a919e] hover:text-[#e4e6eb] hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7CFF3A]"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {isOpen && (
        <div className="grid grid-cols-2 gap-x-3.5 gap-y-2.5 max-h-[68vh] overflow-y-auto px-3.5 pb-3.5 pt-2.5 border-t border-white/8">
          <SliderRow
            id="cluster-count"
            label="Cluster Count"
            value={config.clusterCount}
            min={4}
            max={24}
            step={1}
            format={(v) => String(Math.round(v))}
            onChange={(v) => onUpdateField('clusterCount', v)}
          />
          <SliderRow
            id="nodes-per-cluster"
            label="Nodes / Cluster"
            value={config.nodesPerCluster}
            min={3}
            max={8}
            step={1}
            format={(v) => String(Math.round(v))}
            onChange={(v) => onUpdateField('nodesPerCluster', v)}
          />
          <SliderRow
            id="node-size"
            label="Node Size"
            value={config.nodeSize}
            min={8}
            max={36}
            step={0.5}
            format={(v) => `${v.toFixed(1)}`}
            onChange={(v) => onUpdateField('nodeSize', v)}
          />
          <SliderRow
            id="edge-thickness"
            label="Edge Thickness"
            value={config.edgeThickness}
            min={2}
            max={18}
            step={0.5}
            format={(v) => `${v.toFixed(1)}`}
            onChange={(v) => onUpdateField('edgeThickness', v)}
          />
          <SliderRow
            id="cursor-repel"
            label="Cursor Repel"
            value={config.cursorRepelStrength}
            min={200}
            max={3500}
            step={50}
            format={(v) => String(Math.round(v))}
            onChange={(v) => onUpdateField('cursorRepelStrength', v)}
          />
          <SliderRow
            id="cursor-radius"
            label="Cursor Radius"
            value={config.cursorRadius}
            min={60}
            max={320}
            step={5}
            format={(v) => String(Math.round(v))}
            onChange={(v) => onUpdateField('cursorRadius', v)}
          />
          <SliderRow
            id="mutual-repel"
            label="Mutual Repel"
            value={config.mutualRepelStrength}
            min={50}
            max={900}
            step={10}
            format={(v) => String(Math.round(v))}
            onChange={(v) => onUpdateField('mutualRepelStrength', v)}
          />
          <SliderRow
            id="spring-stiffness"
            label="Spring Stiffness"
            value={config.edgeSpringStiffness}
            min={2}
            max={40}
            step={0.5}
            format={(v) => v.toFixed(1)}
            onChange={(v) => onUpdateField('edgeSpringStiffness', v)}
          />
          <SliderRow
            id="damping"
            label="Damping"
            value={config.damping}
            min={1.0}
            max={12.0}
            step={0.2}
            format={(v) => v.toFixed(1)}
            onChange={(v) => onUpdateField('damping', v)}
          />
          <SliderRow
            id="threshold"
            label="Threshold"
            value={config.threshold}
            min={0.25}
            max={0.85}
            step={0.01}
            onChange={(v) => onUpdateField('threshold', v)}
          />
          <SliderRow
            id="edge-softness"
            label="Edge Softness"
            value={config.edgeSoftness}
            min={0.005}
            max={0.1}
            step={0.002}
            format={(v) => v.toFixed(3)}
            onChange={(v) => onUpdateField('edgeSoftness', v)}
          />
          <SliderRow
            id="specular-intensity"
            label="Specular"
            value={config.specularIntensity}
            min={0.2}
            max={2.5}
            step={0.05}
            onChange={(v) => onUpdateField('specularIntensity', v)}
          />
        </div>
      )}
    </aside>
  );
}
