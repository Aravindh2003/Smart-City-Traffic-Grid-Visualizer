// Traffic light states
export const LIGHT_STATES = {
  RED: 'red',
  YELLOW: 'yellow',
  GREEN: 'green'
};

// Vehicle directions
export const DIRECTIONS = {
  NORTH: 'north',
  SOUTH: 'south',
  EAST: 'east',
  WEST: 'west'
};

// Generate random traffic density
export const generateTrafficDensity = (gridSize) => {
  const density = [];
  for (let i = 0; i < gridSize; i++) {
    density[i] = [];
    for (let j = 0; j < gridSize; j++) {
      density[i][j] = Math.random() * 100;
    }
  }
  return density;
};

// Create initial traffic lights
export const createTrafficLights = (gridSize) => {
  const lights = [];
  for (let i = 0; i < gridSize; i++) {
    lights[i] = [];
    for (let j = 0; j < gridSize; j++) {
      lights[i][j] = {
        horizontal: Math.random() > 0.5 ? LIGHT_STATES.GREEN : LIGHT_STATES.RED,
        vertical: Math.random() > 0.5 ? LIGHT_STATES.GREEN : LIGHT_STATES.RED,
        timer: Math.floor(Math.random() * 100),
        mode: 'auto'
      };
    }
  }
  return lights;
};

// Create initial vehicles
export const createVehicles = (count, gridSize, cellSize) => {
  const vehicles = [];
  for (let i = 0; i < count; i++) {
    vehicles.push({
      id: i,
      x: Math.random() * (gridSize * cellSize),
      y: Math.random() * (gridSize * cellSize),
      direction: Object.values(DIRECTIONS)[Math.floor(Math.random() * 4)],
      speed: 1 + Math.random() * 2,
      color: `hsl(${Math.random() * 360}, 70%, 50%)`
    });
  }
  return vehicles;
};

// Get congestion color
export const getCongestionColor = (density) => {
  if (density < 20) return 'rgba(0, 255, 0, 0.3)';
  if (density < 40) return 'rgba(255, 255, 0, 0.3)';
  if (density < 60) return 'rgba(255, 165, 0, 0.3)';
  if (density < 80) return 'rgba(255, 69, 0, 0.3)';
  return 'rgba(255, 0, 0, 0.3)';
};

// Update traffic light cycle
export const updateTrafficLight = (light) => {
  if (light.mode !== 'auto') return light;
  
  const newLight = { ...light };
  newLight.timer++;
  
  if (newLight.timer > 120) {
    newLight.timer = 0;
    if (newLight.horizontal === LIGHT_STATES.GREEN) {
      newLight.horizontal = LIGHT_STATES.YELLOW;
    } else if (newLight.horizontal === LIGHT_STATES.YELLOW) {
      newLight.horizontal = LIGHT_STATES.RED;
      newLight.vertical = LIGHT_STATES.GREEN;
    } else if (newLight.vertical === LIGHT_STATES.GREEN) {
      newLight.vertical = LIGHT_STATES.YELLOW;
    } else {
      newLight.vertical = LIGHT_STATES.RED;
      newLight.horizontal = LIGHT_STATES.GREEN;
    }
  }
  
  return newLight;
};
