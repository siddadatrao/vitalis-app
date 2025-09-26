import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Alert, Platform } from 'react-native';


import Home from './Home';
import Login from './Login';
import HeartRateView from './MetricView/HeartRateView';
import BloodOxygenView from './MetricView/BloodOxygenView';
import TemperatureView from './MetricView/TemperatureView';
import HRVDataView from './MetricView/HRVDataView';
import BloodGlucoseView from './MetricView/BloodGlucoseView';
import SystolicBPView from './MetricView/SystolicBPView';
import DiastolicBPView from './MetricView/DiastolicBPView';
import RespireationRateView from './MetricView/ResperationRateView';
import Profile from './Profile';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Login" screenOptions={{headerShown: false}}>
          <Stack.Screen name="Home" component={Home} />
          <Stack.Screen name="Login" component={Login} />
          <Stack.Screen name="HeartRate" component={HeartRateView} />
          <Stack.Screen name="BloodOxygenDataView" component={BloodOxygenView} />
          <Stack.Screen name="TemperatureDataView" component={TemperatureView} />
          <Stack.Screen name="HRVDataView" component={HRVDataView} />
          <Stack.Screen name="BloodGlucoseView" component={BloodGlucoseView} />
          <Stack.Screen name="SystolicBPDataView" component={SystolicBPView} />
          <Stack.Screen name="DiastolicBPDataView" component={DiastolicBPView} />
          <Stack.Screen name="ResperationRateDataView" component={RespireationRateView} />
          <Stack.Screen name="Profile" component={Profile} />

        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}