import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import TrafficGrid from './components/TrafficGrid';
import ControlPanel from './components/ControlPanel';
import TrafficChart from './components/TrafficChart';
import MatrixProcessor from './utils/matrixProcessor';
import trafficService from './services/trafficService';
import { 
  createTrafficLights, 
  createVehicles, 
  updateTrafficLight,
  DIRECTIONS 
} from './utils/trafficUtils';

const App = () => {
  // Enhanced state management
  const [gridSize, setGridSize] = useState(15);
  const [simulationSpeed, setSimulationSpeed] = useState(1);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [isRunning, setIsRunning] = useState(true);
  const [droneView, setDroneView] = useState(false);
  
  // Advanced matrix data
  const [trafficDensity, setTrafficDensity] = useState(null);
  const [processedMatrix, setProcessedMatrix] = useState(null);
  const [matrixProcessor] = useState(() => new MatrixProcessor(gridSize));
  const [trafficLights, setTrafficLights] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [hoveredIntersection, setHoveredIntersection] = useState(null);
  const [stats, setStats] = useState({
    avgCongestion: 0,
    totalVehicles: 0,
    matrixOperations: 0
  });

  // Load settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem('trafficSettings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      setGridSize(settings.gridSize || 10);
      setSimulationSpeed(settings.simulationSpeed || 1);
      setShowHeatmap(settings.showHeatmap !== false);
      setDroneView(settings.droneView || false);
    }
  }, []);

  // Save settings to localStorage
  useEffect(() => {
    const settings = {
      gridSize,
      simulationSpeed,
      showHeatmap,
      droneView
    };
    localStorage.setItem('trafficSettings', JSON.stringify(settings));
  }, [gridSize, simulationSpeed, showHeatmap, droneView]);

  // Initialize traffic system
  useEffect(() => {
    setTrafficLights(createTrafficLights(gridSize));
    setVehicles(createVehicles(50, gridSize, 40));
  }, [gridSize]);

  // WebSocket simulation
  useEffect(() => {
    if (isRunning) {
      trafficService.connect(gridSize);
      
      const unsubscribe = trafficService.subscribe((data) => {
        setTrafficDensity(data.trafficDensity);
        setStats({
          avgCongestion: data.avgCongestion,
          totalVehicles: data.totalVehicles
        });
      });
      
      return () => {
        unsubscribe();
        trafficService.disconnect();
      };
    } else {
      trafficService.disconnect();
    }
  }, [isRunning, gridSize]);

  // Animation loop
  useEffect(() => {
    if (!isRunning) return;
    
    const interval = setInterval(() => {
      // Update traffic lights
      setTrafficLights(prev => {
        if (!prev) return prev;
        return prev.map(row => 
          row.map(light => updateTrafficLight(light))
        );
      });
      
      // Update vehicles
      setVehicles(prev => prev.map(vehicle => {
        const cellSize = 40;
        let newX = vehicle.x;
        let newY = vehicle.y;
        
        const speed = vehicle.speed * simulationSpeed;
        
        switch (vehicle.direction) {
          case DIRECTIONS.NORTH:
            newY -= speed;
            if (newY < 0) newY = gridSize * cellSize;
            break;
          case DIRECTIONS.SOUTH:
            newY += speed;
            if (newY > gridSize * cellSize) newY = 0;
            break;
          case DIRECTIONS.EAST:
            newX += speed;
            if (newX > gridSize * cellSize) newX = 0;
            break;
          case DIRECTIONS.WEST:
            newX -= speed;
            if (newX < 0) newX = gridSize * cellSize;
            break;
          default:
            break;
        }
        
        return { ...vehicle, x: newX, y: newY };
      }));
    }, 50 / simulationSpeed);
    
    return () => clearInterval(interval);
  }, [isRunning, simulationSpeed, gridSize]);

  // Handle intersection click
  const handleIntersectionClick = useCallback((row, col) => {
    setTrafficLights(prev => {
      if (!prev) return prev;
      const newLights = [...prev];
      newLights[row] = [...newLights[row]];
      newLights[row][col] = {
        ...newLights[row][col],
        mode: newLights[row][col].mode === 'auto' ? 'manual' : 'auto'
      };
      return newLights;
    });
  }, []);

  // Handle advanced matrix operations
  const handleMatrixOperation = useCallback((operation, result) => {
    setProcessedMatrix({ operation, data: result });
    setStats(prev => ({ ...prev, matrixOperations: prev.matrixOperations + 1 }));
  }, []);

  // Handle grid size change
  const handleGridSizeChange = useCallback((newSize) => {
    setGridSize(newSize);
    setTrafficLights(createTrafficLights(newSize));
    setVehicles(createVehicles(50, newSize, 40));
    matrixProcessor.gridSize = newSize;
  }, [matrixProcessor]);

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <motion.header 
        initial={{ y: -50 }}
        animate={{ y: 0 }}
        className="bg-white shadow-sm border-b"
      >
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-3xl font-bold text-gray-900">
            Advanced Smart City Traffic Grid Visualizer
          </h1>
          <p className="text-gray-600 mt-1">
            Real-time traffic monitoring with advanced matrix operations
          </p>
        </div>
      </motion.header>

      {/* Main Content */}
      <div className="flex">
        {/* Canvas Area */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 p-6"
        >
          <div className={`bg-white rounded-lg shadow-lg p-6 ${droneView ? 'transform scale-75 origin-top-left' : ''}`}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Traffic Grid {droneView && '(Drone View)'}
              </h2>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                  <span className="text-sm text-gray-600">Low Traffic</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                  <span className="text-sm text-gray-600">Medium Traffic</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                  <span className="text-sm text-gray-600">High Traffic</span>
                </div>
              </div>
            </div>
            
            <TrafficGrid
              gridSize={gridSize}
              trafficDensity={processedMatrix?.data || trafficDensity}
              trafficLights={trafficLights}
              vehicles={vehicles}
              showHeatmap={showHeatmap}
              onIntersectionClick={handleIntersectionClick}
              hoveredIntersection={hoveredIntersection}
              onIntersectionHover={setHoveredIntersection}
            />
          </div>
          
          {/* Chart Section */}
          <motion.div 
            initial={{ y: 50 }}
            animate={{ y: 0 }}
            className="mt-6"
          >
            <TrafficChart currentCongestion={stats.avgCongestion} />
          </motion.div>
        </motion.div>

        {/* Control Panel */}
        <ControlPanel
          gridSize={gridSize}
          setGridSize={handleGridSizeChange}
          simulationSpeed={simulationSpeed}
          setSimulationSpeed={setSimulationSpeed}
          showHeatmap={showHeatmap}
          setShowHeatmap={setShowHeatmap}
          isRunning={isRunning}
          setIsRunning={setIsRunning}
          droneView={droneView}
          setDroneView={setDroneView}
          stats={stats}
          trafficDensity={trafficDensity}
          onMatrixOperation={handleMatrixOperation}
        />
      </div>
    </div>
  );
};

export default App;
