import React from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DataVisualizationView from './DataVisualizationView';

interface BloodOxygenViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
}

const BloodOxygenView: React.FC<BloodOxygenViewProps> = ({ navigation, route }) => {
  const config = {
    columnName: "bloodoxygen",
    title: "Blood Oxygen (%)",
    unit: "%",
    color: "#E74C3C",
    yAxisFormatter: (value: number) => `${value.toFixed(1)}%`,
    customStats: (data: any[]) => {
      if (data.length === 0) return [
        { label: 'Average', value: '-- %' },
        { label: 'Latest', value: '-- %' },
      ];

      const average = data.reduce((sum, point) => sum + point.y, 0) / data.length;
      const latest = data[data.length - 1].y;

      return [
        { label: 'Average', value: `${average.toFixed(1)}%` },
        { label: 'Latest', value: `${latest.toFixed(1)}%` },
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

export default BloodOxygenView; 