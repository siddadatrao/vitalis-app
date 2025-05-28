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
    yAxisFormatter: (value: number) => `${Math.round(value)}%`,
    customStats: (data: any[]) => {
      if (data.length === 0) return [
        { label: 'Average', value: '-- %' },
        { label: 'Latest', value: '-- %' },
        { label: 'Status', value: '--' }
      ];

      const average = Math.round(data.reduce((sum, point) => sum + point.y, 0) / data.length);
      const latest = data[data.length - 1].y;
      const status = latest >= 95 ? 'Normal' : latest >= 90 ? 'Low' : 'Critical';

      return [
        { label: 'Average', value: `${average}%` },
        { label: 'Latest', value: `${latest}%` },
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

export default BloodOxygenView; 