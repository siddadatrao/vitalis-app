import React from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DataVisualizationView from './DataVisualizationView';

interface TemperatureViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
}

const TemperatureView: React.FC<TemperatureViewProps> = ({ navigation, route }) => {
  const config = {
    columnName: "temperature",
    title: "Body Temperature (°F)",
    unit: "°F",
    color: "#FF6B35",
    yAxisFormatter: (value: number) => `${value.toFixed(1)}°`,
    customStats: (data: any[]) => {
      if (data.length === 0) return [
        { label: 'Average', value: '-- °F' },
        { label: 'Latest', value: '-- °F' },
        { label: 'Status', value: '--' }
      ];

      // Convert Celsius to Fahrenheit for display
      const convertToF = (celsius: number) => (celsius * 9/5) + 32;
      
      const avgCelsius = data.reduce((sum, point) => sum + point.y, 0) / data.length;
      const latestCelsius = data[data.length - 1].y;
      
      const avgFahrenheit = convertToF(avgCelsius);
      const latestFahrenheit = convertToF(latestCelsius);
      
      const status = latestFahrenheit >= 100.4 ? 'Fever' : 
                    latestFahrenheit >= 99.5 ? 'Elevated' : 
                    latestFahrenheit >= 97.0 ? 'Normal' : 'Low';

      return [
        { label: 'Average', value: `${avgFahrenheit.toFixed(1)}°F` },
        { label: 'Latest', value: `${latestFahrenheit.toFixed(1)}°F` },
        { label: 'Status', value: status }
      ];
    }
  };

  return (
    <DataVisualizationView 
      navigation={navigation} 
      route={route} 
      config={config} 
    />
  );
};

export default TemperatureView; 