import React from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DataVisualizationView from './DataVisualizationView';

interface HeartRateViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
}

const HeartRateView: React.FC<HeartRateViewProps> = ({ navigation, route }) => {
  const config = {
    columnName: "heartrate",
    title: "Heart Rate (BPM)",
    unit: "BPM",
    color: "#97bfb4",
    yAxisFormatter: (value: number) => `${Math.round(value)}`,
  };

  return (
    <DataVisualizationView 
      navigation={navigation} 
      route={route} 
      config={config} 
    />
  );
};

export default HeartRateView; 