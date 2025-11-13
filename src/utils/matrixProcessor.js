// Advanced matrix operations for traffic data
export class MatrixProcessor {
  constructor(gridSize) {
    this.gridSize = gridSize;
    this.history = [];
    this.maxHistory = 100;
  }

  // Sparse matrix implementation for large grids
  createSparseMatrix() {
    return new Map();
  }

  // Matrix convolution for pattern detection
  convolve(matrix, kernel) {
    const result = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(0));
    const kSize = kernel.length;
    const offset = Math.floor(kSize / 2);

    for (let i = offset; i < this.gridSize - offset; i++) {
      for (let j = offset; j < this.gridSize - offset; j++) {
        let sum = 0;
        for (let ki = 0; ki < kSize; ki++) {
          for (let kj = 0; kj < kSize; kj++) {
            sum += matrix[i - offset + ki][j - offset + kj] * kernel[ki][kj];
          }
        }
        result[i][j] = sum;
      }
    }
    return result;
  }

  // Detect traffic patterns using edge detection
  detectCongestionPatterns(trafficMatrix) {
    const sobelX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
    const sobelY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
    
    const gradX = this.convolve(trafficMatrix, sobelX);
    const gradY = this.convolve(trafficMatrix, sobelY);
    
    const magnitude = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(0));
    
    for (let i = 0; i < this.gridSize; i++) {
      for (let j = 0; j < this.gridSize; j++) {
        magnitude[i][j] = Math.sqrt(gradX[i][j] ** 2 + gradY[i][j] ** 2);
      }
    }
    
    return magnitude;
  }

  // Matrix clustering for traffic zones
  clusterTrafficZones(trafficMatrix, numClusters = 5) {
    const points = [];
    for (let i = 0; i < this.gridSize; i++) {
      for (let j = 0; j < this.gridSize; j++) {
        points.push({ x: i, y: j, value: trafficMatrix[i][j] });
      }
    }

    // Simple k-means clustering
    const clusters = this.kMeans(points, numClusters);
    const clusterMatrix = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(0));
    
    points.forEach((point, idx) => {
      clusterMatrix[point.x][point.y] = clusters[idx];
    });
    
    return clusterMatrix;
  }

  // K-means clustering implementation
  kMeans(points, k) {
    const centroids = [];
    for (let i = 0; i < k; i++) {
      centroids.push({
        x: Math.random() * this.gridSize,
        y: Math.random() * this.gridSize,
        value: Math.random() * 100
      });
    }

    let assignments = new Array(points.length);
    let changed = true;
    let iterations = 0;

    while (changed && iterations < 100) {
      changed = false;
      
      // Assign points to nearest centroid
      for (let i = 0; i < points.length; i++) {
        let minDist = Infinity;
        let cluster = 0;
        
        for (let j = 0; j < k; j++) {
          const dist = this.euclideanDistance(points[i], centroids[j]);
          if (dist < minDist) {
            minDist = dist;
            cluster = j;
          }
        }
        
        if (assignments[i] !== cluster) {
          assignments[i] = cluster;
          changed = true;
        }
      }
      
      // Update centroids
      for (let j = 0; j < k; j++) {
        const clusterPoints = points.filter((_, i) => assignments[i] === j);
        if (clusterPoints.length > 0) {
          centroids[j] = {
            x: clusterPoints.reduce((sum, p) => sum + p.x, 0) / clusterPoints.length,
            y: clusterPoints.reduce((sum, p) => sum + p.y, 0) / clusterPoints.length,
            value: clusterPoints.reduce((sum, p) => sum + p.value, 0) / clusterPoints.length
          };
        }
      }
      
      iterations++;
    }

    return assignments;
  }

  euclideanDistance(p1, p2) {
    return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2 + (p1.value - p2.value) ** 2);
  }

  // Matrix interpolation for smooth transitions
  interpolateMatrix(matrix1, matrix2, factor) {
    const result = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(0));
    
    for (let i = 0; i < this.gridSize; i++) {
      for (let j = 0; j < this.gridSize; j++) {
        result[i][j] = matrix1[i][j] * (1 - factor) + matrix2[i][j] * factor;
      }
    }
    
    return result;
  }

  // Pathfinding using A* algorithm
  findOptimalPath(start, end, obstacleMatrix) {
    const openSet = [start];
    const closedSet = new Set();
    const gScore = new Map();
    const fScore = new Map();
    const cameFrom = new Map();

    gScore.set(`${start.x},${start.y}`, 0);
    fScore.set(`${start.x},${start.y}`, this.heuristic(start, end));

    while (openSet.length > 0) {
      // Find node with lowest fScore
      let current = openSet.reduce((min, node) => {
        const currentF = fScore.get(`${node.x},${node.y}`) || Infinity;
        const minF = fScore.get(`${min.x},${min.y}`) || Infinity;
        return currentF < minF ? node : min;
      });

      if (current.x === end.x && current.y === end.y) {
        return this.reconstructPath(cameFrom, current);
      }

      openSet.splice(openSet.indexOf(current), 1);
      closedSet.add(`${current.x},${current.y}`);

      const neighbors = this.getNeighbors(current);
      
      for (const neighbor of neighbors) {
        const neighborKey = `${neighbor.x},${neighbor.y}`;
        
        if (closedSet.has(neighborKey) || 
            neighbor.x < 0 || neighbor.x >= this.gridSize ||
            neighbor.y < 0 || neighbor.y >= this.gridSize ||
            obstacleMatrix[neighbor.x][neighbor.y] > 80) {
          continue;
        }

        const tentativeG = (gScore.get(`${current.x},${current.y}`) || 0) + 1;

        if (!openSet.find(n => n.x === neighbor.x && n.y === neighbor.y)) {
          openSet.push(neighbor);
        } else if (tentativeG >= (gScore.get(neighborKey) || 0)) {
          continue;
        }

        cameFrom.set(neighborKey, current);
        gScore.set(neighborKey, tentativeG);
        fScore.set(neighborKey, tentativeG + this.heuristic(neighbor, end));
      }
    }

    return []; // No path found
  }

  heuristic(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  getNeighbors(node) {
    return [
      { x: node.x - 1, y: node.y },
      { x: node.x + 1, y: node.y },
      { x: node.x, y: node.y - 1 },
      { x: node.x, y: node.y + 1 }
    ];
  }

  reconstructPath(cameFrom, current) {
    const path = [current];
    let currentKey = `${current.x},${current.y}`;
    
    while (cameFrom.has(currentKey)) {
      current = cameFrom.get(currentKey);
      path.unshift(current);
      currentKey = `${current.x},${current.y}`;
    }
    
    return path;
  }

  // Matrix statistics
  calculateMatrixStats(matrix) {
    let sum = 0, min = Infinity, max = -Infinity;
    const values = [];
    
    for (let i = 0; i < this.gridSize; i++) {
      for (let j = 0; j < this.gridSize; j++) {
        const val = matrix[i][j];
        sum += val;
        min = Math.min(min, val);
        max = Math.max(max, val);
        values.push(val);
      }
    }
    
    const mean = sum / (this.gridSize * this.gridSize);
    values.sort((a, b) => a - b);
    const median = values[Math.floor(values.length / 2)];
    
    const variance = values.reduce((acc, val) => acc + (val - mean) ** 2, 0) / values.length;
    const stdDev = Math.sqrt(variance);
    
    return { mean, median, min, max, stdDev, variance };
  }

  // Add matrix to history for temporal analysis
  addToHistory(matrix) {
    this.history.push({
      timestamp: Date.now(),
      data: matrix.map(row => [...row])
    });
    
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  // Analyze temporal patterns
  analyzeTemporalPatterns() {
    if (this.history.length < 2) return null;
    
    const changes = [];
    for (let i = 1; i < this.history.length; i++) {
      const prev = this.history[i - 1].data;
      const curr = this.history[i].data;
      
      let totalChange = 0;
      for (let row = 0; row < this.gridSize; row++) {
        for (let col = 0; col < this.gridSize; col++) {
          totalChange += Math.abs(curr[row][col] - prev[row][col]);
        }
      }
      
      changes.push({
        timestamp: this.history[i].timestamp,
        change: totalChange / (this.gridSize * this.gridSize)
      });
    }
    
    return changes;
  }
}

export default MatrixProcessor;
