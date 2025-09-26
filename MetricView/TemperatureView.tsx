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
      ];

      // Convert Celsius to Fahrenheit for display
      const convertToF = (celsius: number) => (celsius * 9/5) + 32;
      
      const avgTemp = data.reduce((sum, point) => sum + point.y, 0) / data.length;
      const latestTemp = data[data.length - 1].y;

      return [
        { label: 'Average', value: `${avgTemp.toFixed(1)}°F` },
        { label: 'Latest', value: `${latestTemp.toFixed(1)}°F` },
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