import React, { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import trafficService from '../services/trafficService';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const TrafficChart = ({ currentCongestion }) => {
  const [chartData, setChartData] = useState({
    labels: [],
    datasets: [{
      label: 'Average Congestion (%)',
      data: [],
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4,
    }]
  });

  useEffect(() => {
    const loadHistoricalData = async () => {
      const data = await trafficService.getHistoricalData();
      setChartData({
        labels: data.map(d => d.time),
        datasets: [{
          label: 'Average Congestion (%)',
          data: data.map(d => d.congestion),
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
        }]
      });
    };
    
    loadHistoricalData();
  }, []);

  useEffect(() => {
    if (currentCongestion !== undefined) {
      setChartData(prev => {
        const newLabels = [...prev.labels, new Date().toLocaleTimeString()];
        const newData = [...prev.datasets[0].data, currentCongestion];
        
        // Keep only last 20 data points
        if (newLabels.length > 20) {
          newLabels.shift();
          newData.shift();
        }
        
        return {
          labels: newLabels,
          datasets: [{
            ...prev.datasets[0],
            data: newData
          }]
        };
      });
    }
  }, [currentCongestion]);

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Live Traffic Congestion Trends',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: {
          display: true,
          text: 'Congestion (%)'
        }
      },
      x: {
        title: {
          display: true,
          text: 'Time'
        }
      }
    },
    animation: {
      duration: 750,
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-lg">
      <Line data={chartData} options={options} />
    </div>
  );
};

export default TrafficChart;
