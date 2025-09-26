import React from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DataVisualizationView from './DataVisualizationView';

interface RespireationViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
}

const RespireationRateView: React.FC<RespireationViewProps> = ({ navigation, route }) => {
  const config = {
    columnName: "respirationrate",
    title: "Respiration Rate bmp",
    unit: "bpm",
    color: "#f4a261",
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

export default RespireationRateView; 