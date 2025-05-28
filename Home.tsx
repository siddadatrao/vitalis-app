import React, { useState, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';


import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  useColorScheme,
  Modal,
  ActivityIndicator,
} from 'react-native';


import { Card } from './Card'
import {push_user_data} from './datalayer'
import { user_data, combined_data,  } from './types';

import { NativeModules } from 'react-native';
const { YCProductBridge } = NativeModules;

const FIVE_MINUTES_MS = 300000;  // 5 minutes in milliseconds
//const FIVE_MINUTES_MS = 60000;  // 5 minutes in milliseconds


export default function Home({ navigation, route }: { navigation: NativeStackNavigationProp<any>, route: RouteProp<any> }) {
  const [devices, setDevices] = useState<{ name: string; uuid: string }[]>([]);
  const [status, setStatus] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showDeviceSelection, setShowDeviceSelection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('Checking connection...');
  const [userHealthData, setUserHealthData] = useState<user_data>({
    user_data_field: {name: '', user_id: ''},
    heart_rate: {startTimeStamp: '', mode: '', heartRate: 0},
    blood_pressure: {startTimeStamp: '', mode: '', systolicBloodPressure: 0, diastolicBloodPressure: 0},
    combined: {
      startTimeStamp: '',
      step: 0,
      empty1: 0,
      empty2: 0,
      empty3: 0,
      bloodOxygen: 0,
      respirationRate: 0,
      hrv: 0,
      cvrr: 0,
      temperature: 0,
      temperatureValid: false,
      fat: 0,
      bloodGlucose: 0
    }
  })
  const [healthMonitoring, setHealthMonitoring] = useState('')
  const isDarkMode = useColorScheme() === 'dark';
  const userHealthDataRef = useRef(userHealthData);

  const checkConnectionStatus = async () => {
    try {
      // Try to fetch heart rate to check if device is connected
      // Give it more time before timing out
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection check timeout')), 10000) // 10 second timeout
      );
      
      const fetchPromise = YCProductBridge.fetchHeartRate();
      
      await Promise.race([fetchPromise, timeoutPromise]);
      
      setIsConnected(true);
      setConnectionStatus('Connected');
      console.log("CONNECTION CHECK SUCCESS")
      return true;
    } catch (err) {
      console.log("CONNECTION CHECK FAILED:", err);
      setIsConnected(false);
      setConnectionStatus('Not connected');
      return false;
    }
  };

  const scan = async () => {
    try {
      setIsScanning(true);
      setConnectionStatus('Scanning for devices...');
      const results = await YCProductBridge.scanForDevices();
      setDevices(results);
      setIsScanning(false);
      if (results.length > 0) {
        setShowDeviceSelection(true);
      } else {
        setConnectionStatus('No devices found');
      }
    } catch (err) {
      setIsScanning(false);
      setStatus('Scan error: ' + JSON.stringify(err));
      setConnectionStatus('Scan failed');
    }
  };

  const connect = async (uuid: string) => {
    try {
      setConnectionStatus('Connecting...');
      const state = await YCProductBridge.connectToDevice(uuid);
      setStatus(`Connected to device (state=${state})`);
      setIsConnected(true);
      setConnectionStatus('Connected');
      setShowDeviceSelection(false);
      
      // After successful connection, start health monitoring and fetch data
      await setHealthDataCollection();
      await fetchAll();
    } catch (err) {
      setStatus('Connect error: ' + JSON.stringify(err));
      setConnectionStatus('Connection failed');
      setIsConnected(false);
    }
  };

  const initializeConnection = async () => {
    const connected = await checkConnectionStatus();
    if (!connected) {
      // Auto-scan for devices if not connected
      await scan();
    } else {
      // If already connected, proceed with health monitoring
      await setHealthDataCollection();
      await fetchAll();
    }
  };

  const push_data = async () => {
    await push_user_data(userHealthData)
  }

  const parse_health_data = async (result: string) => {
    const entries: [string, string][] = result
      .split(',')
      .map((str: string) => str.trim())
      .filter((s: string) => Boolean(s))
      .map((str: string): [string, string] => {
        const parts = str.split(':');
        if (parts.length !== 2) return ['', ''];
        const [key, value] = parts.map((s: string) => s.trim());
        return [key, value];
      });
      return entries;
    }

  const fetchHR = async () => {
    try {
      const result = await YCProductBridge.fetchHeartRate();
      var data_arr: [string , string][] = await parse_health_data(result)
      console.log(data_arr)
      if ((data_arr.length == 3) && (data_arr[0][0] === 'startTimeStamp' && data_arr[1][0] === 'mode' && data_arr[2][0] === 'heartRate')) {
        console.log("UPDATINGHR")
        
        return new Promise<void>((resolve) => {
          setUserHealthData(prev => {
            const updated = {
              ...prev,
              heart_rate: {startTimeStamp: data_arr[0][1], mode: data_arr[1][1], heartRate: parseInt(data_arr[2][1])} 
            };
            userHealthDataRef.current = updated;
            resolve(); // Resolve after state and ref are updated
            return updated;
          });
        });
      }
      
    } catch (err) {
      console.log('HR error: ' + JSON.stringify(err));
      throw err; // Re-throw to handle in fetchAll
    }
  };

  const fetchCombined = async () => {
    try {
      const result = await YCProductBridge.fetchCombined();
      var data_arr: [string, string][] = await parse_health_data(result);
      console.log(data_arr);
      
      // Convert the array of tuples into an object
      const combinedData: combined_data = {
        startTimeStamp: '',
        step: 0,
        empty1: 0,
        empty2: 0,
        empty3: 0,
        bloodOxygen: 0,
        respirationRate: 0,
        hrv: 0,
        cvrr: 0,
        temperature: 0,
        temperatureValid: false,
        fat: 0,
        bloodGlucose: 0
      };

      data_arr.forEach(([key, value]) => {
        switch (key) {
          case 'startTimeStamp':
            combinedData.startTimeStamp = value;
            break;
          case 'step':
            combinedData.step = parseInt(value);
            break;
          case 'heartRate':
            combinedData.empty1 = parseInt(value);
            break;
          case 'systolicBloodPressure':
            combinedData.empty2 = parseInt(value);
            break;
          case 'diastolicBloodPressure':
            combinedData.empty3 = parseInt(value);
            break;
          case 'bloodOxygen':
            combinedData.bloodOxygen = parseInt(value);
            break;
          case 'respirationRate':
            combinedData.respirationRate = parseInt(value);
            break;
          case 'hrv':
            combinedData.hrv = parseInt(value);
            break;
          case 'cvrr':
            combinedData.cvrr = parseInt(value);
            break;
          case 'temperature':
            combinedData.temperature = parseFloat(value);
            break;
          case 'temperatureValid':
            combinedData.temperatureValid = value === 'true';
            break;
          case 'fat':
            combinedData.fat = parseFloat(value);
            break;
          case 'bloodGlucose':
            combinedData.bloodGlucose = parseFloat(value);
            break;
        }
      });

      console.log("UPDATINGHEALTHCOMBINED")
      
      // Return a promise that resolves when the state is updated
      return new Promise<void>((resolve) => {
        setUserHealthData(prev => {
          const updated = {
            ...prev,
            combined: combinedData
          };
          userHealthDataRef.current = updated;
          resolve(); 
          return updated;
        });
      });
      
    } catch (err) {
      console.log('Combined data error: ' + JSON.stringify(err));
      throw err; 
    }
  };


  const fetchBloodPressure = async () => {
    try {
      const result = await YCProductBridge.fetchBloodPressure();
      var data_arr: [string , string][] = await parse_health_data(result)
      console.log(data_arr)
      if ((data_arr.length == 4) && (data_arr[0][0] === 'startTimeStamp' && data_arr[1][0] === 'mode' && data_arr[2][0] === 'systolicBloodPressure' && data_arr[3][0] === 'diastolicBloodPressure')) {
        console.log("UPDATINGBLOODPRESSURE")
        
        return new Promise<void>((resolve) => {
          setUserHealthData(prev => {
            const updated = {
              ...prev,
              blood_pressure: {startTimeStamp: data_arr[0][1], mode: data_arr[1][1], systolicBloodPressure: parseInt(data_arr[2][1]), diastolicBloodPressure: parseInt(data_arr[3][1])} 
            };
            userHealthDataRef.current = updated;
            resolve(); 
            return updated;
          });
        });
      }
    } catch (err) {
      console.log('BP error: ' + JSON.stringify(err));
      throw err; // Re-throw to handle in fetchAll
    }
  };

  const fetchAll = async () => {
    try {
      await fetchBloodPressure();
      await fetchHR();
      await fetchCombined(); 
      
      await push_user_data(userHealthDataRef.current);
    } catch (error) {
      console.error('Error in fetchAll:', error);
    }
  }

  const setHealthDataCollection = async () => {
    try {
      console.log("Setting automatic healthdata collection")
      const result = await YCProductBridge.setDeviceHealthMonitoringMode();
      setHealthMonitoring(result)
    } catch(err) {
      setHealthMonitoring('Error in setting automatic health ' + JSON.stringify(err))
    }
  }

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        console.log('App came to foreground');
        initializeConnection();
      }
    };

    // Set user data
    console.log(route.params?.userinfo?.user_id)

    setUserHealthData(prev => {
      const updated = {
        ...prev,
        user_data_field: {name: "route.params?.userinfo?.email", user_id: route.params?.userinfo?.user_id}
      };
      userHealthDataRef.current = updated;
      return updated;
    });

    initializeConnection();

    const subscription = AppState.addEventListener('change', handleAppStateChange);
  
    const interval = setInterval(() => {
      console.log('Logs every 5 minutes');
      if (isConnected) {
        fetchAll();
      }
    }, FIVE_MINUTES_MS);
  
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  const renderDeviceItem = ({ item }: { item: { name: string; uuid: string } }) => (
    <Pressable
      style={styles.deviceItem}
      onPress={() => connect(item.uuid)}
    >
      <Text style={styles.deviceName}>{item.name || 'Unknown Device'}</Text>
      <Text style={styles.deviceUuid}>{item.uuid}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: isDarkMode ? '#F2F2E0' : '#F2F2E0' }]}>
      <View style={styles.connectionBar}>
        <View style={styles.connectionInfo}>
          <Text style={styles.connectionText}>{connectionStatus}</Text>
          {isScanning && <ActivityIndicator size="small" color="#4A4A4A" style={{ marginLeft: 8 }} />}
        </View>
        {!isConnected && !isScanning && (
          <Pressable onPress={scan} style={styles.scanButton}>
            <Text style={styles.scanButtonText}>Scan</Text>
          </Pressable>
        )}
      </View>

      {/* Device Selection Modal */}
      <Modal
        visible={showDeviceSelection}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDeviceSelection(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Device</Text>
            <FlatList
              data={devices}
              keyExtractor={(item) => item.uuid}
              renderItem={renderDeviceItem}
              style={styles.deviceList}
            />
            <Pressable 
              style={styles.modalCloseButton}
              onPress={() => setShowDeviceSelection(false)}
            >
              <Text style={styles.modalCloseText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <View style={styles.greetingContainer}>
        <Text style={styles.greetingText}>Goodmorning</Text>
        <Text style={styles.nameText}>{userHealthData.user_data_field.user_id}</Text>
      </View>

      <View style={styles.healthcardsContainer}>
        <Card 
          healthName="Systolic BP"
          value={userHealthData.blood_pressure.systolicBloodPressure}
        />
        <Card 
          healthName="Diastolic BP"
          value={userHealthData.blood_pressure.diastolicBloodPressure}
        />
        <Card

          healthName="Heart Rate"
          value={userHealthData.heart_rate.heartRate}
          onPress={() => navigation.navigate('HeartRate', {userHealthData})}
          backgroundColor="#A8C8BC"
        />
        <Card 
          healthName="Blood Oxygen"
          value={userHealthData.combined.bloodOxygen}
          onPress={() => navigation.navigate('BloodOxygenDataView', {userHealthData})}
        />
        {userHealthData.combined.temperatureValid && (
          <Card 
            healthName="Temperature"
            value={Number((userHealthData.combined.temperature * (9/5) + 32).toFixed(1))}
            onPress={() => navigation.navigate('TemperatureDataView', {userHealthData})}
          />
        )}
        <Card 
          healthName="Resperation Rate"
          value={userHealthData.combined.respirationRate}
        />
        <Card 
          healthName="HRV"
          value={userHealthData.combined.hrv}
        />
        <Card 
          healthName="Blood Glucose"
          value={userHealthData.combined.bloodGlucose}
        />

      </View>
      
      <Pressable onPress={fetchAll} style={styles.button}>
        <Text style={styles.buttonText}>Get All Data</Text>
      </Pressable>
      
      {/* <Pressable onPress={setHealthDataCollection} style={styles.button}>
        <Text style={styles.buttonText}>Set Automatic</Text>
      </Pressable> */}
      {/* <Pressable onPress={connect} style={styles.button}>
        <Text style={styles.buttonText}>Connect</Text>
      </Pressable> */}
      {/* <Pressable onPress={scan} style={styles.button}>
        <Text style={styles.buttonText}>Scan</Text>
      </Pressable> */}

      <Pressable onPress={push_data} style={styles.button}>
        <Text style={styles.buttonText}>Push Data</Text>
      </Pressable>


    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 60 },
  healthcardsContainer: { flexDirection: 'row', justifyContent: 'flex-start', flexWrap: 'wrap'},
  greetingContainer: {
    backgroundColor: '#F8F4E3',
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#E5E0D1',
  },
  greetingText: {
    fontSize: 20,
    fontWeight: '500',
    color: '#4A4A4A',
    marginBottom: 4,
  },
  nameText: {
    fontSize: 28,
    fontWeight: '600',
    color: '#4A4A4A',
  },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  button: {
    backgroundColor: '#F8F4E3',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E0D1',
  },
  buttonText: { 
    color: '#4A4A4A',
    fontSize: 16,
    fontWeight: '500',
  },
  device: { padding: 12, borderBottomWidth: 1, borderColor: '#ccc' },
  deviceText: { fontSize: 14 },
  debugText: { fontSize: 16, marginTop: 10, fontWeight: '500'},
  status: { marginTop: 20, fontSize: 14 },
  connectionBar: {
    backgroundColor: '#F8F4E3',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E5E0D1',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  connectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#4A4A4A',
  },
  scanButton: {
    backgroundColor: '#97bfb4',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  scanButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#F8F4E3',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#4A4A4A',
    marginBottom: 20,
    textAlign: 'center',
  },
  deviceList: {
    maxHeight: 300,
  },
  deviceItem: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E0D1',
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#4A4A4A',
    marginBottom: 4,
  },
  deviceUuid: {
    fontSize: 12,
    color: '#666666',
  },
  modalCloseButton: {
    backgroundColor: '#97bfb4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  modalCloseText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
});