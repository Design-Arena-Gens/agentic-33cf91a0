'use client';

import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface DataPoint {
  time: string;
  price: number;
  ahma: number;
  volume: number;
}

function calculateAHMA(prices: number[], period: number = 20): number[] {
  const ahma: number[] = [];

  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      ahma.push(prices[i]);
      continue;
    }

    const slice = prices.slice(i - period + 1, i + 1);
    const min = Math.min(...slice);
    const max = Math.max(...slice);
    const range = max - min;

    if (range === 0) {
      ahma.push(prices[i]);
      continue;
    }

    const bins = 10;
    const binWidth = range / bins;
    const histogram = new Array(bins).fill(0);

    slice.forEach(price => {
      const binIndex = Math.min(Math.floor((price - min) / binWidth), bins - 1);
      histogram[binIndex]++;
    });

    const maxBinIndex = histogram.indexOf(Math.max(...histogram));
    const modalPrice = min + (maxBinIndex + 0.5) * binWidth;

    const weights = slice.map(price => {
      const distance = Math.abs(price - modalPrice);
      return Math.exp(-distance / (range * 0.3));
    });

    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const weightedSum = slice.reduce((sum, price, idx) => sum + price * weights[idx], 0);

    ahma.push(weightedSum / totalWeight);
  }

  return ahma;
}

function generateMockData(points: number = 100): DataPoint[] {
  const data: DataPoint[] = [];
  let price = 100;
  const prices: number[] = [];

  for (let i = 0; i < points; i++) {
    const change = (Math.random() - 0.5) * 4;
    price += change;
    price = Math.max(80, Math.min(120, price));
    prices.push(price);
  }

  const ahmaValues = calculateAHMA(prices);

  for (let i = 0; i < points; i++) {
    data.push({
      time: `${i}`,
      price: parseFloat(prices[i].toFixed(2)),
      ahma: parseFloat(ahmaValues[i].toFixed(2)),
      volume: Math.floor(Math.random() * 1000000) + 500000,
    });
  }

  return data;
}

export default function Home() {
  const [data, setData] = useState<DataPoint[]>([]);
  const [period, setPeriod] = useState(20);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    setData(generateMockData(100));
  }, []);

  useEffect(() => {
    if (!isLive) return;

    const interval = setInterval(() => {
      setData(prevData => {
        const newData = [...prevData];
        const lastPrice = newData[newData.length - 1].price;
        const change = (Math.random() - 0.5) * 4;
        const newPrice = Math.max(80, Math.min(120, lastPrice + change));

        const prices = newData.map(d => d.price);
        prices.push(newPrice);

        const ahmaValues = calculateAHMA(prices, period);

        newData.shift();
        newData.push({
          time: `${parseInt(newData[newData.length - 1].time) + 1}`,
          price: parseFloat(newPrice.toFixed(2)),
          ahma: parseFloat(ahmaValues[ahmaValues.length - 1].toFixed(2)),
          volume: Math.floor(Math.random() * 1000000) + 500000,
        });

        return newData;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isLive, period]);

  const handlePeriodChange = (newPeriod: number) => {
    setPeriod(newPeriod);
    const prices = data.map(d => d.price);
    const ahmaValues = calculateAHMA(prices, newPeriod);

    setData(prevData =>
      prevData.map((point, idx) => ({
        ...point,
        ahma: parseFloat(ahmaValues[idx].toFixed(2))
      }))
    );
  };

  const handleReset = () => {
    setData(generateMockData(100));
    setIsLive(false);
  };

  return (
    <div style={{ padding: '20px', backgroundColor: '#0f0f1e', minHeight: '100vh', color: '#fff' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <h1 style={{ textAlign: 'center', marginBottom: '10px', color: '#00d4ff' }}>
          AHMA Indicator
        </h1>
        <p style={{ textAlign: 'center', marginBottom: '30px', color: '#888' }}>
          Adaptive Histogram-based Moving Average
        </p>

        <div style={{
          backgroundColor: '#1a1a2e',
          padding: '20px',
          borderRadius: '10px',
          marginBottom: '20px',
          display: 'flex',
          gap: '20px',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div>
            <label style={{ marginRight: '10px', color: '#aaa' }}>Period:</label>
            <input
              type="range"
              min="5"
              max="50"
              value={period}
              onChange={(e) => handlePeriodChange(parseInt(e.target.value))}
              style={{ marginRight: '10px' }}
            />
            <span style={{ color: '#00d4ff', fontWeight: 'bold' }}>{period}</span>
          </div>

          <button
            onClick={() => setIsLive(!isLive)}
            style={{
              padding: '10px 20px',
              backgroundColor: isLive ? '#ff4444' : '#00d4ff',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            {isLive ? 'Stop Live' : 'Start Live'}
          </button>

          <button
            onClick={handleReset}
            style={{
              padding: '10px 20px',
              backgroundColor: '#666',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            Reset Data
          </button>
        </div>

        <div style={{ backgroundColor: '#1a1a2e', padding: '20px', borderRadius: '10px', marginBottom: '20px' }}>
          <h2 style={{ marginTop: 0, color: '#00d4ff', fontSize: '18px' }}>Price & AHMA</h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="time" stroke="#666" />
              <YAxis stroke="#666" domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid #00d4ff' }}
                labelStyle={{ color: '#00d4ff' }}
              />
              <Legend />
              <Line type="monotone" dataKey="price" stroke="#ff6b6b" strokeWidth={2} dot={false} name="Price" />
              <Line type="monotone" dataKey="ahma" stroke="#00d4ff" strokeWidth={2} dot={false} name="AHMA" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div style={{ backgroundColor: '#1a1a2e', padding: '20px', borderRadius: '10px' }}>
          <h2 style={{ marginTop: 0, color: '#00d4ff', fontSize: '18px' }}>Volume</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="time" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid #00d4ff' }}
                labelStyle={{ color: '#00d4ff' }}
              />
              <Bar dataKey="volume" fill="#4ecdc4" name="Volume" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={{
          backgroundColor: '#1a1a2e',
          padding: '20px',
          borderRadius: '10px',
          marginTop: '20px',
          color: '#aaa',
          fontSize: '14px'
        }}>
          <h3 style={{ color: '#00d4ff', marginTop: 0 }}>How AHMA Works:</h3>
          <ul style={{ lineHeight: '1.8' }}>
            <li>Creates a histogram of price distribution over the period</li>
            <li>Identifies the modal (most frequent) price bin</li>
            <li>Applies adaptive weighting based on distance from modal price</li>
            <li>Calculates weighted moving average with higher weight on modal prices</li>
            <li>Responds faster to trend changes while filtering noise</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
