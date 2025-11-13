import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import MatrixProcessor from '../utils/matrixProcessor';

const ControlPanel = ({
  gridSize,
  setGridSize,
  simulationSpeed,
  setSimulationSpeed,
  showHeatmap,
  setShowHeatmap,
  isRunning,
  setIsRunning,
  droneView,
  setDroneView,
  stats,
  trafficDensity,
  onMatrixOperation
}) => {
  const [matrixProcessor] = useState(() => new MatrixProcessor(gridSize));
  const [analysisMode, setAnalysisMode] = useState('basic');
  const [selectedOperation, setSelectedOperation] = useState('none');
  const [matrixStats, setMatrixStats] = useState(null);
  const [patterns, setPatterns] = useState(null);
  const [clusters, setClusters] = useState(null);
  const [pathfinding, setPathfinding] = useState({ start: null, end: null, path: [] });

  // Update matrix processor when grid size changes
  useEffect(() => {
    matrixProcessor.gridSize = gridSize;
  }, [gridSize, matrixProcessor]);

  // Analyze traffic matrix when data updates
  useEffect(() => {
    if (trafficDensity && analysisMode !== 'basic') {
      const stats = matrixProcessor.calculateMatrixStats(trafficDensity);
      setMatrixStats(stats);
      
      if (analysisMode === 'patterns') {
        const detectedPatterns = matrixProcessor.detectCongestionPatterns(trafficDensity);
        setPatterns(detectedPatterns);
      }
      
      if (analysisMode === 'clustering') {
        const clusterData = matrixProcessor.clusterTrafficZones(trafficDensity, 5);
        setClusters(clusterData);
      }
      
      matrixProcessor.addToHistory(trafficDensity);
    }
  }, [trafficDensity, analysisMode, matrixProcessor]);

  const handleMatrixOperation = (operation) => {
    if (!trafficDensity) return;
    
    let result = null;
    
    switch (operation) {
      case 'smooth':
        const smoothKernel = [
          [0.1, 0.1, 0.1],
          [0.1, 0.2, 0.1],
          [0.1, 0.1, 0.1]
        ];
        result = matrixProcessor.convolve(trafficDensity, smoothKernel);
        break;
        
      case 'sharpen':
        const sharpenKernel = [
          [0, -1, 0],
          [-1, 5, -1],
          [0, -1, 0]
        ];
        result = matrixProcessor.convolve(trafficDensity, sharpenKernel);
        break;
        
      case 'edge':
        result = matrixProcessor.detectCongestionPatterns(trafficDensity);
        break;
        
      case 'cluster':
        result = matrixProcessor.clusterTrafficZones(trafficDensity, 5);
        break;
        
      default:
        return;
    }
    
    if (result && onMatrixOperation) {
      onMatrixOperation(operation, result);
    }
  };

  const handlePathfindingClick = (row, col) => {
    if (!pathfinding.start) {
      setPathfinding(prev => ({ ...prev, start: { x: row, y: col } }));
    } else if (!pathfinding.end) {
      const end = { x: row, y: col };
      const path = matrixProcessor.findOptimalPath(pathfinding.start, end, trafficDensity);
      setPathfinding(prev => ({ ...prev, end, path }));
    } else {
      setPathfinding({ start: null, end: null, path: [] });
    }
  };

  return (
    <motion.div
      initial={{ x: 300 }}
      animate={{ x: 0 }}
      className="w-96 bg-white p-6 shadow-lg border-l max-h-screen overflow-y-auto"
    >
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Advanced Traffic Control</h2>
      
      {/* Basic Controls */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 text-gray-700">Simulation</h3>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-600 mb-2">
            Grid Size: {gridSize}x{gridSize} ({gridSize * gridSize} cells)
          </label>
          <input
            type="range"
            min="5"
            max="50"
            value={gridSize}
            onChange={(e) => setGridSize(parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
        </div>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-600 mb-2">
            Speed: {simulationSpeed}x
          </label>
          <input
            type="range"
            min="0.1"
            max="5"
            step="0.1"
            value={simulationSpeed}
            onChange={(e) => setSimulationSpeed(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
        </div>
        
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`px-4 py-2 rounded-lg font-medium ${
              isRunning 
                ? 'bg-red-500 hover:bg-red-600 text-white' 
                : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
          >
            {isRunning ? 'Pause' : 'Start'}
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-medium"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Analysis Mode */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 text-gray-700">Analysis Mode</h3>
        <select
          value={analysisMode}
          onChange={(e) => setAnalysisMode(e.target.value)}
          className="w-full p-2 border rounded-lg"
        >
          <option value="basic">Basic View</option>
          <option value="patterns">Pattern Detection</option>
          <option value="clustering">Traffic Clustering</option>
          <option value="pathfinding">Pathfinding</option>
          <option value="temporal">Temporal Analysis</option>
        </select>
      </div>

      {/* Matrix Operations */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 text-gray-700">Matrix Operations</h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => handleMatrixOperation('smooth')}
            className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm"
          >
            Smooth
          </button>
          <button
            onClick={() => handleMatrixOperation('sharpen')}
            className="px-3 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded text-sm"
          >
            Sharpen
          </button>
          <button
            onClick={() => handleMatrixOperation('edge')}
            className="px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded text-sm"
          >
            Edge Detect
          </button>
          <button
            onClick={() => handleMatrixOperation('cluster')}
            className="px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded text-sm"
          >
            Cluster
          </button>
        </div>
      </div>

      {/* Matrix Statistics */}
      {matrixStats && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3 text-gray-700">Matrix Statistics</h3>
          <div className="bg-gray-50 p-3 rounded-lg text-sm space-y-1">
            <div className="flex justify-between">
              <span>Mean:</span>
              <span className="font-mono">{matrixStats.mean.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Median:</span>
              <span className="font-mono">{matrixStats.median.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Std Dev:</span>
              <span className="font-mono">{matrixStats.stdDev.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Range:</span>
              <span className="font-mono">{matrixStats.min.toFixed(1)} - {matrixStats.max.toFixed(1)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Pathfinding Controls */}
      {analysisMode === 'pathfinding' && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3 text-gray-700">Pathfinding</h3>
          <div className="text-sm text-gray-600 mb-2">
            Click grid to set start and end points
          </div>
          <div className="bg-gray-50 p-3 rounded-lg text-sm">
            <div>Start: {pathfinding.start ? `(${pathfinding.start.x}, ${pathfinding.start.y})` : 'Not set'}</div>
            <div>End: {pathfinding.end ? `(${pathfinding.end.x}, ${pathfinding.end.y})` : 'Not set'}</div>
            <div>Path Length: {pathfinding.path.length} steps</div>
          </div>
          <button
            onClick={() => setPathfinding({ start: null, end: null, path: [] })}
            className="mt-2 px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white rounded text-sm"
          >
            Clear Path
          </button>
        </div>
      )}

      {/* View Options */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 text-gray-700">View Options</h3>
        
        <div className="space-y-2">
          <label className="flex items-center text-sm">
            <input
              type="checkbox"
              checked={showHeatmap}
              onChange={(e) => setShowHeatmap(e.target.checked)}
              className="mr-2"
            />
            Congestion Heatmap
          </label>
          
          <label className="flex items-center text-sm">
            <input
              type="checkbox"
              checked={droneView}
              onChange={(e) => setDroneView(e.target.checked)}
              className="mr-2"
            />
            Drone View Mode
          </label>
        </div>
      </div>

      {/* Live Statistics */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 text-gray-700">Live Statistics</h3>
        
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Avg Congestion:</span>
            <span className="font-mono">{stats.avgCongestion?.toFixed(1)}%</span>
          </div>
          
          <div className="flex justify-between">
            <span>Total Vehicles:</span>
            <span className="font-mono">{stats.totalVehicles}</span>
          </div>
          
          <div className="flex justify-between">
            <span>Active Intersections:</span>
            <span className="font-mono">{gridSize * gridSize}</span>
          </div>
          
          <div className="flex justify-between">
            <span>Matrix Size:</span>
            <span className="font-mono">{(gridSize * gridSize * 4 / 1024).toFixed(1)}KB</span>
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 text-gray-700">Performance</h3>
        <div className="text-sm text-gray-600">
          <div>Render Time: ~16ms (60 FPS)</div>
          <div>Memory Usage: {((gridSize * gridSize * 32) / 1024).toFixed(1)}KB</div>
          <div>Operations/sec: {Math.floor(1000 / (50 / simulationSpeed))}</div>
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-blue-50 p-4 rounded-lg">
        <h4 className="font-medium text-blue-800 mb-2">Advanced Controls</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Ctrl+Click: Multi-select cells</li>
          <li>• Shift+Drag: Select area</li>
          <li>• Mouse wheel: Zoom in/out</li>
          <li>• Right-click: Context menu</li>
          <li>• Space: Pause/Resume</li>
        </ul>
      </div>
    </motion.div>
  );
};

export default ControlPanel;
