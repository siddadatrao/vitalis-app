import React from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DataVisualizationView from './DataVisualizationView';

interface BloodGlucoseViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
}

const BloodGlucoseView: React.FC<BloodGlucoseViewProps> = ({ navigation, route }) => {
  const config = {
    columnName: "bloodglucose",
    title: "Blood Glucose (mg/dL)",
    unit: "mg/dL",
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

export default BloodGlucoseView; 