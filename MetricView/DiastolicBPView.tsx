import React from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DataVisualizationView from './DataVisualizationView';

interface DiastolicBPViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
}

const DiastolicBPView: React.FC<DiastolicBPViewProps> = ({ navigation, route }) => {
  const config = {
    columnName: "diastolicbloodpressure",
    title: "Diastolic Blood Pressure (mmHg)",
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

export default DiastolicBPView; 