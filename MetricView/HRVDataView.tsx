import React from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DataVisualizationView from './DataVisualizationView';

interface HRVDataViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
}

const HRVDataView: React.FC<HRVDataViewProps> = ({ navigation, route }) => {
  const config = {
    columnName: "hrv",
    title: "Heart Rate Variability (ms)",
    unit: "ms",
    color: "#e8b4a0",
    yAxisFormatter: (value: number) => `${value.toFixed(1)}`,
  };

  return (
    <DataVisualizationView 
      navigation={navigation} 
      route={route} 
      config={config} 
    />
  );
};

export default HRVDataView; 