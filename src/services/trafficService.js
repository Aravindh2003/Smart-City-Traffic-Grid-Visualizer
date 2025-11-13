import { generateTrafficDensity } from '../utils/trafficUtils';

class TrafficService {
  constructor() {
    this.listeners = [];
    this.isRunning = false;
    this.interval = null;
  }

  // Simulate WebSocket connection
  connect(gridSize) {
    this.isRunning = true;
    this.interval = setInterval(() => {
      const data = {
        timestamp: Date.now(),
        trafficDensity: generateTrafficDensity(gridSize),
        avgCongestion: Math.random() * 100,
        totalVehicles: Math.floor(50 + Math.random() * 200)
      };
      this.notifyListeners(data);
    }, 3000);
  }

  disconnect() {
    this.isRunning = false;
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  subscribe(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  notifyListeners(data) {
    this.listeners.forEach(listener => listener(data));
  }

  // Simulate API call for historical data
  async getHistoricalData() {
    return new Promise(resolve => {
      setTimeout(() => {
        const data = Array.from({ length: 20 }, (_, i) => ({
          time: new Date(Date.now() - (19 - i) * 60000).toLocaleTimeString(),
          congestion: Math.random() * 100
        }));
        resolve(data);
      }, 500);
    });
  }
}

export default new TrafficService();
