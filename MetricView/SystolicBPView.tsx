import React from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DataVisualizationView from './DataVisualizationView';

interface SystolicBPViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
}

const SystolicBPView: React.FC<SystolicBPViewProps> = ({ navigation, route }) => {
  const config = {
    columnName: "systolicbloodpressure",
    title: "Systolic Blood Pressure (mmHg)",
    unit: "mmHg",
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

export default SystolicBPView; 