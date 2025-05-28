import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import Home from './Home';
import Login from './Login';
import HeartRateView from './HeartRateView';
import BloodOxygenView from './BloodOxygenView';
import TemperatureView from './TemperatureView';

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
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}