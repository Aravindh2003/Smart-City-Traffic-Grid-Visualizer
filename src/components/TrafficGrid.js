import React, { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import { getCongestionColor, LIGHT_STATES, DIRECTIONS } from '../utils/trafficUtils';

const TrafficGrid = ({ 
  gridSize, 
  trafficDensity, 
  trafficLights, 
  vehicles, 
  showHeatmap,
  onIntersectionClick,
  hoveredIntersection,
  onIntersectionHover 
}) => {
  const canvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const [selectedCells, setSelectedCells] = useState(new Set());
  const [dragStart, setDragStart] = useState(null);
  const [viewportOffset, setViewportOffset] = useState({ x: 0, y: 0 });
  const [zoomLevel, setZoomLevel] = useState(1);
  const [layers, setLayers] = useState({
    grid: true,
    heatmap: true,
    traffic: true,
    vehicles: true,
    analytics: false
  });

  const cellSize = useMemo(() => 40 * zoomLevel, [zoomLevel]);
  const canvasSize = useMemo(() => gridSize * cellSize, [gridSize, cellSize]);
  
  // Virtual scrolling viewport
  const viewport = useMemo(() => {
    const startRow = Math.max(0, Math.floor(-viewportOffset.y / cellSize));
    const endRow = Math.min(gridSize, startRow + Math.ceil(800 / cellSize) + 2);
    const startCol = Math.max(0, Math.floor(-viewportOffset.x / cellSize));
    const endCol = Math.min(gridSize, startCol + Math.ceil(800 / cellSize) + 2);
    
    return { startRow, endRow, startCol, endCol };
  }, [viewportOffset, cellSize, gridSize]);

  // Advanced grid rendering with layers
  const drawAdvancedGrid = useCallback((ctx) => {
    if (!layers.grid) return;
    
    ctx.save();
    ctx.translate(viewportOffset.x, viewportOffset.y);
    
    // Grid lines with sub-grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1 / zoomLevel;
    
    // Major grid lines
    for (let i = viewport.startRow; i <= viewport.endRow; i++) {
      ctx.beginPath();
      ctx.moveTo(viewport.startCol * cellSize, i * cellSize);
      ctx.lineTo(viewport.endCol * cellSize, i * cellSize);
      ctx.stroke();
    }
    
    for (let j = viewport.startCol; j <= viewport.endCol; j++) {
      ctx.beginPath();
      ctx.moveTo(j * cellSize, viewport.startRow * cellSize);
      ctx.lineTo(j * cellSize, viewport.endRow * cellSize);
      ctx.stroke();
    }
    
    // Sub-grid for high zoom
    if (zoomLevel > 2) {
      ctx.strokeStyle = '#f3f4f6';
      ctx.lineWidth = 0.5 / zoomLevel;
      const subDivisions = 4;
      const subCellSize = cellSize / subDivisions;
      
      for (let i = viewport.startRow; i < viewport.endRow; i++) {
        for (let s = 1; s < subDivisions; s++) {
          const y = i * cellSize + s * subCellSize;
          ctx.beginPath();
          ctx.moveTo(viewport.startCol * cellSize, y);
          ctx.lineTo(viewport.endCol * cellSize, y);
          ctx.stroke();
        }
      }
      
      for (let j = viewport.startCol; j < viewport.endCol; j++) {
        for (let s = 1; s < subDivisions; s++) {
          const x = j * cellSize + s * subCellSize;
          ctx.beginPath();
          ctx.moveTo(x, viewport.startRow * cellSize);
          ctx.lineTo(x, viewport.endRow * cellSize);
          ctx.stroke();
        }
      }
    }
    
    ctx.restore();
  }, [layers.grid, viewportOffset, zoomLevel, viewport, cellSize]);

  // Multi-layer heatmap with gradients
  const drawAdvancedHeatmap = useCallback((ctx) => {
    if (!layers.heatmap || !trafficDensity) return;
    
    ctx.save();
    ctx.translate(viewportOffset.x, viewportOffset.y);
    
    for (let i = viewport.startRow; i < viewport.endRow; i++) {
      for (let j = viewport.startCol; j < viewport.endCol; j++) {
        if (i >= gridSize || j >= gridSize) continue;
        
        const density = trafficDensity[i][j];
        const x = j * cellSize;
        const y = i * cellSize;
        
        // Create radial gradient for each cell
        const gradient = ctx.createRadialGradient(
          x + cellSize/2, y + cellSize/2, 0,
          x + cellSize/2, y + cellSize/2, cellSize/2
        );
        
        const color = getCongestionColor(density);
        const baseColor = color.replace('rgba(', '').replace(')', '').split(',');
        const r = baseColor[0], g = baseColor[1], b = baseColor[2];
        
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.6)`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.1)`);
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, cellSize, cellSize);
        
        // Add density text for high zoom
        if (zoomLevel > 1.5) {
          ctx.fillStyle = '#374151';
          ctx.font = `${10 * zoomLevel}px Arial`;
          ctx.textAlign = 'center';
          ctx.fillText(
            density.toFixed(0), 
            x + cellSize/2, 
            y + cellSize/2 + 3
          );
        }
      }
    }
    
    ctx.restore();
  }, [layers.heatmap, trafficDensity, viewportOffset, viewport, cellSize, gridSize, zoomLevel]);

  // Advanced traffic lights with animations
  const drawAdvancedTrafficLights = useCallback((ctx) => {
    if (!layers.traffic || !trafficLights) return;
    
    ctx.save();
    ctx.translate(viewportOffset.x, viewportOffset.y);
    
    for (let i = viewport.startRow; i < viewport.endRow; i++) {
      for (let j = viewport.startCol; j < viewport.endCol; j++) {
        if (i >= gridSize || j >= gridSize) continue;
        
        const light = trafficLights[i][j];
        const x = j * cellSize + cellSize / 2;
        const y = i * cellSize + cellSize / 2;
        const lightSize = 8 * zoomLevel;
        
        // Intersection base with shadow
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#374151';
        ctx.beginPath();
        ctx.arc(x, y, lightSize, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Traffic light signals with glow effect
        const drawLight = (offsetX, offsetY, state, isHorizontal) => {
          const lightX = x + offsetX * zoomLevel;
          const lightY = y + offsetY * zoomLevel;
          const size = 3 * zoomLevel;
          
          // Glow effect for active lights
          if (state === LIGHT_STATES.GREEN || state === LIGHT_STATES.RED) {
            ctx.shadowColor = state === LIGHT_STATES.GREEN ? '#10b981' : '#ef4444';
            ctx.shadowBlur = 8 * zoomLevel;
          }
          
          ctx.fillStyle = state === LIGHT_STATES.GREEN ? '#10b981' : 
                          state === LIGHT_STATES.YELLOW ? '#f59e0b' : '#ef4444';
          
          if (isHorizontal) {
            ctx.fillRect(lightX - size, lightY - size/2, size * 2, size);
          } else {
            ctx.fillRect(lightX - size/2, lightY - size, size, size * 2);
          }
          
          ctx.shadowBlur = 0;
        };
        
        drawLight(-12, 0, light.horizontal, true);
        drawLight(0, -12, light.vertical, false);
        
        // Manual mode indicator
        if (light.mode === 'manual') {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2 * zoomLevel;
          ctx.setLineDash([4 * zoomLevel, 4 * zoomLevel]);
          ctx.beginPath();
          ctx.arc(x, y, lightSize + 4 * zoomLevel, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        
        // Cell coordinates for high zoom
        if (zoomLevel > 2) {
          ctx.fillStyle = '#6b7280';
          ctx.font = `${8 * zoomLevel}px Arial`;
          ctx.textAlign = 'center';
          ctx.fillText(`${i},${j}`, x, y + lightSize + 15 * zoomLevel);
        }
      }
    }
    
    ctx.restore();
  }, [layers.traffic, trafficLights, viewportOffset, viewport, cellSize, gridSize, zoomLevel]);

  // Enhanced vehicle rendering with trails
  const drawAdvancedVehicles = useCallback((ctx) => {
    if (!layers.vehicles || !vehicles) return;
    
    ctx.save();
    ctx.translate(viewportOffset.x, viewportOffset.y);
    
    vehicles.forEach(vehicle => {
      // Only draw vehicles in viewport
      if (vehicle.x < viewport.startCol * cellSize - cellSize ||
          vehicle.x > viewport.endCol * cellSize + cellSize ||
          vehicle.y < viewport.startRow * cellSize - cellSize ||
          vehicle.y > viewport.endRow * cellSize + cellSize) {
        return;
      }
      
      const size = 4 * zoomLevel;
      
      // Vehicle trail
      if (vehicle.trail && zoomLevel > 1) {
        // Convert HSL to HSLA with transparency
        const hslaColor = vehicle.color.includes('hsl(') 
          ? vehicle.color.replace('hsl(', 'hsla(').replace(')', ', 0.25)')
          : vehicle.color;
        ctx.strokeStyle = hslaColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vehicle.trail[0].x, vehicle.trail[0].y);
        vehicle.trail.forEach(point => ctx.lineTo(point.x, point.y));
        ctx.stroke();
      }
      
      // Vehicle body with gradient
      const gradient = ctx.createRadialGradient(
        vehicle.x, vehicle.y, 0,
        vehicle.x, vehicle.y, size
      );
      gradient.addColorStop(0, vehicle.color);
      
      // Convert HSL to HSLA with transparency for gradient
      const gradientColor = vehicle.color.includes('hsl(') 
        ? vehicle.color.replace('hsl(', 'hsla(').replace(')', ', 0.5)')
        : vehicle.color;
      gradient.addColorStop(1, gradientColor);
      
      ctx.fillStyle = gradient;
      ctx.fillRect(vehicle.x - size/2, vehicle.y - size/2, size, size);
      
      // Direction indicator with arrow
      ctx.fillStyle = '#000';
      const arrowSize = size * 0.6;
      const dirX = vehicle.direction === DIRECTIONS.EAST ? arrowSize : 
                   vehicle.direction === DIRECTIONS.WEST ? -arrowSize : 0;
      const dirY = vehicle.direction === DIRECTIONS.SOUTH ? arrowSize : 
                   vehicle.direction === DIRECTIONS.NORTH ? -arrowSize : 0;
      
      // Draw arrow
      ctx.beginPath();
      ctx.moveTo(vehicle.x + dirX, vehicle.y + dirY);
      ctx.lineTo(vehicle.x + dirX * 0.5 - dirY * 0.3, vehicle.y + dirY * 0.5 + dirX * 0.3);
      ctx.lineTo(vehicle.x + dirX * 0.5 + dirY * 0.3, vehicle.y + dirY * 0.5 - dirX * 0.3);
      ctx.closePath();
      ctx.fill();
      
      // Vehicle ID for high zoom
      if (zoomLevel > 2.5) {
        ctx.fillStyle = '#374151';
        ctx.font = `${6 * zoomLevel}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText(vehicle.id, vehicle.x, vehicle.y - size - 2);
      }
    });
    
    ctx.restore();
  }, [layers.vehicles, vehicles, viewportOffset, viewport, cellSize, zoomLevel]);

  // Selection overlay
  const drawSelectionOverlay = useCallback((ctx) => {
    if (selectedCells.size === 0) return;
    
    ctx.save();
    ctx.translate(viewportOffset.x, viewportOffset.y);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.2)';
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    
    selectedCells.forEach(cellKey => {
      const [row, col] = cellKey.split(',').map(Number);
      const x = col * cellSize;
      const y = row * cellSize;
      ctx.fillRect(x, y, cellSize, cellSize);
      ctx.strokeRect(x, y, cellSize, cellSize);
    });
    
    ctx.restore();
  }, [selectedCells, viewportOffset, cellSize]);

  // Main render function
  useEffect(() => {
    const canvas = canvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!canvas || !overlayCanvas) return;
    
    const ctx = canvas.getContext('2d');
    const overlayCtx = overlayCanvas.getContext('2d');
    
    // Clear canvases
    ctx.clearRect(0, 0, 800, 600);
    overlayCtx.clearRect(0, 0, 800, 600);
    
    // Set clipping region
    ctx.save();
    ctx.rect(0, 0, 800, 600);
    ctx.clip();
    
    // Draw layers in order
    drawAdvancedHeatmap(ctx);
    drawAdvancedGrid(ctx);
    drawAdvancedTrafficLights(ctx);
    drawAdvancedVehicles(ctx);
    
    ctx.restore();
    
    // Draw overlay elements
    drawSelectionOverlay(overlayCtx);
  }, [drawAdvancedGrid, drawAdvancedHeatmap, drawAdvancedTrafficLights, 
      drawAdvancedVehicles, drawSelectionOverlay]);

  // Enhanced mouse interactions
  const handleMouseDown = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - viewportOffset.x) / cellSize;
    const y = (e.clientY - rect.top - viewportOffset.y) / cellSize;
    const col = Math.floor(x);
    const row = Math.floor(y);
    
    if (e.shiftKey) {
      setDragStart({ row, col });
    } else if (e.ctrlKey || e.metaKey) {
      const cellKey = `${row},${col}`;
      setSelectedCells(prev => {
        const newSet = new Set(prev);
        if (newSet.has(cellKey)) {
          newSet.delete(cellKey);
        } else {
          newSet.add(cellKey);
        }
        return newSet;
      });
    } else {
      setSelectedCells(new Set());
      if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {
        onIntersectionClick(row, col);
      }
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoomLevel(prev => Math.max(0.5, Math.min(5, prev * delta)));
  };

  return (
    <div className="relative">
      {/* Layer Controls */}
      <div className="absolute top-2 right-2 bg-white p-2 rounded shadow-lg z-10">
        <div className="text-xs font-medium mb-2">Layers</div>
        {Object.entries(layers).map(([key, value]) => (
          <label key={key} className="flex items-center text-xs mb-1">
            <input
              type="checkbox"
              checked={value}
              onChange={(e) => setLayers(prev => ({...prev, [key]: e.target.checked}))}
              className="mr-1"
            />
            {key.charAt(0).toUpperCase() + key.slice(1)}
          </label>
        ))}
      </div>

      {/* Zoom Controls */}
      <div className="absolute bottom-2 right-2 bg-white p-2 rounded shadow-lg z-10">
        <div className="text-xs font-medium mb-2">Zoom: {zoomLevel.toFixed(1)}x</div>
        <div className="flex gap-1">
          <button 
            onClick={() => setZoomLevel(prev => Math.max(0.5, prev * 0.8))}
            className="px-2 py-1 bg-gray-200 rounded text-xs"
          >-</button>
          <button 
            onClick={() => setZoomLevel(1)}
            className="px-2 py-1 bg-gray-200 rounded text-xs"
          >1x</button>
          <button 
            onClick={() => setZoomLevel(prev => Math.min(5, prev * 1.2))}
            className="px-2 py-1 bg-gray-200 rounded text-xs"
          >+</button>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative overflow-hidden border rounded-lg" style={{width: 800, height: 600}}>
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          onMouseDown={handleMouseDown}
          onWheel={handleWheel}
          className="absolute inset-0 cursor-crosshair"
        />
        <canvas
          ref={overlayCanvasRef}
          width={800}
          height={600}
          className="absolute inset-0 pointer-events-none"
        />
      </div>

      {/* Selection Info */}
      {selectedCells.size > 0 && (
        <div className="absolute bottom-2 left-2 bg-white p-2 rounded shadow-lg text-xs">
          Selected: {selectedCells.size} cells
        </div>
      )}
    </div>
  );
};

export default TrafficGrid;
