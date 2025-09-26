import React, { useState, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { getApp } from '@react-native-firebase/app';
import { getAuth } from '@react-native-firebase/auth';


import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  useColorScheme,
  Modal,
  ActivityIndicator,
  Dimensions,
  ScrollView,
} from 'react-native';

import { Card } from './Card'
import {push_user_data} from './datalayer'
import { user_data, combined_data, heart_rate, simple_blood_pressure, EmptyUserData, get_timestamp } from './devices/watch1';

import { NativeModules } from 'react-native';
const { YCProductBridge } = NativeModules;

//const TIME_INTERVAL = 60000; // 1 minute
//const TIME_INTERVAL = 300000;  // 5 minutes
const TIME_INTERVAL = 1800000

// Global interval variable
let globalInterval: NodeJS.Timeout | null = null;

export default function Home({ navigation, route }: { navigation: NativeStackNavigationProp<any>, route: RouteProp<any> }) {
  const [devices, setDevices] = useState<{ name: string; uuid: string }[]>([]);
  const [status, setStatus] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showDeviceSelection, setShowDeviceSelection] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('Checking connection...');
  const [userHealthData, setUserHealthData] = useState<user_data>(EmptyUserData)
  const isDarkMode = useColorScheme() === 'dark';
  const userHealthDataRef = useRef(userHealthData);
  
  // Get screen dimensions for responsive design
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;

  const checkConnectionStatus = async () => {
    try {
      console.log('🔍 Starting connection check...');
      const currentPeripheral = await YCProductBridge.currentPeripheral();
      console.log('📱 Current peripheral:', currentPeripheral);
      
      if (currentPeripheral) {
        console.log('✅ Device found, setting connected status');
        setConnectionStatus('Connected');
        setIsConnected(true);
        return currentPeripheral;
      } else {
        console.log('❌ No device found, setting not connected status');
        setConnectionStatus('Not connected');
        setIsConnected(false);
        return null;
      }
    } catch (error) {
      console.log('❌ Error checking connection:', error);
      setConnectionStatus('Not connected');
      setIsConnected(false);
      return null;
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
      
      // // After successful connection, start health monitoring and fetch data
      setAppDataCollection(true);
    } catch (err) {
      console.log('Connect error: ' + JSON.stringify(err))
      setStatus('Connect error: ' + JSON.stringify(err));
      setConnectionStatus('Connection failed');
      setIsConnected(false);
    }
  };

  const initializeConnection = async (): Promise<boolean> => {
    console.log('🔌 initializeConnection: Starting...');
    try {
      const connected_device = await checkConnectionStatus();
      console.log('🔌 initializeConnection: Connection check result:', connected_device);
      
      if (connected_device == null) {
        console.log('🔌 initializeConnection: Not connected, starting scan...');
        // Auto-scan for devices if not connected
        await scan();
        return false;
      } else {
        console.log("Connected and ready to go")
        return true;
      }
    } catch (error) {
      console.log('❌ initializeConnection: Error occurred:', error);
      return false;
    }
  };

  const fetchHR = async (): Promise<heart_rate[]> => {
    try {
      const result = await YCProductBridge.fetchHeartRate();
      const heart_rate_array: heart_rate[] = result;
      
      return new Promise((resolve) => {
        // Simulate async processing if needed
        setTimeout(() => {
          resolve(heart_rate_array);
        }, 0);
      });
      
    } catch (err) {
      console.log('HR error: ' + JSON.stringify(err));
      throw err;
    }
  };

  const fetchCombined = async (): Promise<combined_data[]> => {
    try {
      const result = await YCProductBridge.fetchCombined();
      const combined_data_array: combined_data[] = result;      
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(combined_data_array);
        }, 0);
      });
      
    } catch (err) {
      console.log('Combined data error: ' + JSON.stringify(err));
      throw err; 
    }
  };


  const fetchBloodPressure = async (): Promise<simple_blood_pressure[]> => {
    try {
      const result = await YCProductBridge.fetchBloodPressure();

      const blood_pressure_array: simple_blood_pressure[] = result;
      
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(blood_pressure_array);
        }, 0);
      });
      
    } catch (err) {
      console.log('BP error: ' + JSON.stringify(err));
      throw err;
    }
  };

  const fetchAll = async () => {
    try {
      const blood_pressure_data = await fetchBloodPressure();
      const heart_rate_data = await fetchHR();
      const combined_data = await fetchCombined(); 

      const map1 = new Map(heart_rate_data.map((o: heart_rate) => [o.startTimeStamp, o]));
      const map2 = new Map(combined_data.map((o: combined_data) => [o.startTimeStamp, o]));
      const map3 = new Map(blood_pressure_data.map((o: simple_blood_pressure) => [o.startTimeStamp, o]));

      const timestamps = Array.from(new Set([...map1.keys(), ...map2.keys(), ...map3.keys()]))
        .filter((timestamp): timestamp is number => timestamp != null && !isNaN(timestamp))
        .sort((a: number, b: number) => a - b);

      const merged = timestamps.map(timestamp => {
        const heartRateData = map1.get(timestamp);
        const combinedData = map2.get(timestamp);
        const bloodPressureData = map3.get(timestamp);

        return {
          user_data_field: {name: route.params?.userinfo?.name, user_id: route.params?.userinfo?.user_id || ''},
          heart_rate: {
            startTimeStamp: timestamp,
            mode: heartRateData?.mode ?? '',
            heartRate: heartRateData?.heartRate ?? 0
          },
          blood_pressure: {
            startTimeStamp: timestamp,
            mode: bloodPressureData?.mode ?? '',
            systolicBloodPressure: bloodPressureData?.systolicBloodPressure ?? 0,
            diastolicBloodPressure: bloodPressureData?.diastolicBloodPressure ?? 0
          },
          combined: {
            startTimeStamp: timestamp,
            step: combinedData?.step ?? 0,
            systolicBloodPressure: combinedData?.systolicBloodPressure ?? 0,
            diastolicBloodPressure: combinedData?.diastolicBloodPressure ?? 0,
            bloodOxygen: combinedData?.bloodOxygen ?? 0,
            respirationRate: combinedData?.respirationRate ?? 0,
            hrv: combinedData?.hrv ?? 0,
            cvrr: combinedData?.cvrr ?? 0,
            temperature: combinedData?.temperature ?? 0,
            temperatureValid: combinedData?.temperatureValid ?? false,
            fat: combinedData?.fat ?? 0,
            bloodGlucose: combinedData?.bloodGlucose ?? 0
          }
        };
      });

      setUserHealthData(merged[merged.length - 1]) // Use the latest data

      // Always push data first, then try to delete
      await push_user_data(merged);
      console.log('Successfully pushed data');
      
      // Delete Data 
      try {
        const result = await YCProductBridge.delete_data();      
      } catch (err) {
        console.log(' Could not delete data ' + JSON.stringify(err));
      }
    } catch (error) {
      console.error('Error in fetchAll:', error);
      // Display no data to read
      return false
    }

    return true
  }

  const setHealthDataCollection = async () => {
    try {
      console.log("Setting automatic healthdata collection")
      const result = await YCProductBridge.setDeviceHealthMonitoringMode();
    } catch(err) {
      console.log("Error setting automatic health collection")
    }
  }

  const setAppDataCollection = async (connectionStatus?: boolean) => {
    // Clear any existing interval first
    if (globalInterval) {
      clearInterval(globalInterval);
      globalInterval = null;
    }

    // Use passed parameter or fall back to state
    const isConnectedNow = connectionStatus !== undefined ? connectionStatus : isConnected;

    console.log("Is Connected Check")
    console.log(isConnected)

    if (isConnectedNow) {
      setHealthDataCollection();
      fetchAll();
      globalInterval = setInterval(() => {
      
        setHealthDataCollection();
        fetchAll();
      
      }, TIME_INTERVAL);
    } else {
      console.log('Not starting timer - device not connected');
    }
  }



  useEffect(() => {
    console.log('Use Effect is running');

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        console.log('App came to foreground');
        initializeConnection();
      }
    };

    // Set user data
    console.log('Setting user data:', route.params?.userinfo?.user_id);
    console.log('Email from route params:', route.params?.userinfo?.name);
    console.log('Full route params:', JSON.stringify(route.params, null, 2));

    setUserHealthData(prev => {
      const updated = {
        ...prev,
        user_data_field: {name: route.params?.userinfo?.name || "no-email", user_id: route.params?.userinfo?.user_id || "no-user-id"}
      };
      userHealthDataRef.current = updated;
      return updated;
    });

    // First check connection
    const runInit = async () => {
      console.log('Starting initial connection check...');
      const isConnected = await initializeConnection();
      console.log('Initial connection check completed, isConnected:', isConnected);
      setAppDataCollection(isConnected);
    };

    runInit();

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      console.log('🧹 Cleaning up Home component');
      if (globalInterval) {
        console.log('🧹 Cleaning up interval');
        clearInterval(globalInterval);
      }
      subscription.remove();
    };
  }, []);

  // Define responsive styles based on screen dimensions
  const styles = StyleSheet.create({
    container: { 
      flex: 1, 
      padding: Math.min(screenWidth * 0.03, 15), 
      paddingTop: screenHeight * 0.08, 
    },
    healthcardsScrollContainer: {
      maxHeight: screenHeight * 0.6, 
      marginBottom: screenHeight * 0.02, 
    },
    healthcardsContainer: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      flexWrap: 'wrap',
      paddingHorizontal: screenWidth * 0.01, 
      width: '100%',
      alignItems: 'flex-start',
      maxWidth: '100%',
    },
    greetingContainer: {
      backgroundColor: '#F8F4E3',
      padding: Math.min(screenWidth * 0.03, 15), 
      borderRadius: Math.max(screenWidth * 0.04, 16), 
      marginBottom: screenHeight * 0.03, 
      borderWidth: 2,
      borderColor: '#E5E0D1',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    greetingContent: {
      flex: 1,
    },
    greetingText: {
      fontSize: Math.max(screenWidth * 0.05, 18), 
      fontWeight: '500',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.005, 
    },
    nameText: {
      fontSize: Math.max(screenWidth * 0.07, 24), 
      fontWeight: '600',
      color: '#4A4A4A',
    },

    title: { 
      fontSize: Math.max(screenWidth * 0.05, 18),
      fontWeight: 'bold', 
      marginBottom: screenHeight * 0.012, 
    },
    button: {
      backgroundColor: '#F8F4E3',
      padding: screenWidth * 0.04, 
      borderRadius: Math.max(screenWidth * 0.03, 12), 
      marginBottom: screenHeight * 0.02, 
      alignItems: 'center',
      borderWidth: 2,
      borderColor: '#E5E0D1',
    },
    buttonText: { 
      color: '#4A4A4A',
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '500',
    },
    device: { 
      padding: screenWidth * 0.03,
      borderBottomWidth: 1, 
      borderColor: '#ccc' 
    },
    deviceText: { 
      fontSize: Math.max(screenWidth * 0.035, 12), 
    },
    debugText: { 
      fontSize: Math.max(screenWidth * 0.04, 14), 
      marginTop: screenHeight * 0.012,
      fontWeight: '500'
    },
    status: { 
      marginTop: screenHeight * 0.025, 
      fontSize: Math.max(screenWidth * 0.035, 12), 
    },
    connectionBar: {
      backgroundColor: '#F8F4E3',
      padding: screenWidth * 0.03, 
      borderRadius: Math.max(screenWidth * 0.03, 12), 
      marginBottom: screenHeight * 0.02, 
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
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '500',
      color: '#4A4A4A',
    },
    scanButton: {
      backgroundColor: '#ee975d',
      paddingHorizontal: screenWidth * 0.04, 
      paddingVertical: screenHeight * 0.01, 
      borderRadius: Math.max(screenWidth * 0.02, 8), 
    },
    scanButtonText: {
      fontSize: Math.max(screenWidth * 0.035, 12),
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
      padding: screenWidth * 0.05, 
      borderTopLeftRadius: Math.max(screenWidth * 0.05, 20), 
      borderTopRightRadius: Math.max(screenWidth * 0.05, 20), 
      maxHeight: '70%',
    },
    modalTitle: {
      fontSize: Math.max(screenWidth * 0.05, 18),
      fontWeight: '600',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.025, 
      textAlign: 'center',
    },
    deviceList: {
      maxHeight: screenHeight * 0.3, 
    },
    deviceItem: {
      backgroundColor: '#FFFFFF',
      padding: screenWidth * 0.04, 
      borderRadius: Math.max(screenWidth * 0.03, 12),
      marginBottom: screenHeight * 0.01,
      borderWidth: 1,
      borderColor: '#E5E0D1',
    },
    deviceName: {
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '500',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.005, 
    },
    deviceUuid: {
      fontSize: Math.max(screenWidth * 0.03, 10), 
      color: '#666666',
    },
    modalCloseButton: {
      backgroundColor: '#ee975d',
      padding: screenWidth * 0.04, 
      borderRadius: Math.max(screenWidth * 0.03, 12), 
      alignItems: 'center',
      marginTop: screenHeight * 0.02, 
    },
    modalCloseText: {
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '500',
      color: '#FFFFFF',
    },
    timestampContainer: {
      backgroundColor: '#F8F4E3',
      padding: screenWidth * 0.03, 
      borderRadius: Math.max(screenWidth * 0.03, 12),
      marginBottom: screenHeight * 0.02,
      borderWidth: 2,
      borderColor: '#E5E0D1',
      alignItems: 'center',
    },
    timestampLabel: {
      fontSize: Math.max(screenWidth * 0.035, 12),
      fontWeight: '500',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.005, 
    },
    timestampValue: {
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '600',
      color: '#4A4A4A',
    },
    noDataContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    noDataText: {
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '500',
      color: '#4A4A4A',
      marginRight: screenWidth * 0.02,
    },
    infoButton: {
      backgroundColor: '#ee975d',
      borderRadius: Math.max(screenWidth * 0.015, 8),
      width: Math.max(screenWidth * 0.04, 16),
      height: Math.max(screenWidth * 0.04, 16),
      alignItems: 'center',
      justifyContent: 'center',
    },
    infoIcon: {
      fontSize: Math.max(screenWidth * 0.03, 12),
      color: '#FFFFFF',
      fontWeight: 'bold',
    },
    infoModalText: {
      fontSize: Math.max(screenWidth * 0.04, 14),
      color: '#4A4A4A',
      lineHeight: Math.max(screenHeight * 0.025, 20),
      marginBottom: screenHeight * 0.015,
      textAlign: 'center',
    },
    profileButton: {
      backgroundColor: '#ee975d',
      padding: screenWidth * 0.03,
      borderRadius: Math.max(screenWidth * 0.03, 12),
      alignItems: 'center',
    },
    profileButtonText: {
      color: '#FFFFFF',
      fontSize: Math.max(screenWidth * 0.04, 14),
      fontWeight: '500',
    },
  });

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

      {/* Info Modal */}
      <Modal
        visible={showInfoModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowInfoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Data Collection Info</Text>
            <Text style={styles.infoModalText}>
              Health data is automatically collected every 30 minutes when your device is connected.
            </Text>
            <Text style={styles.infoModalText}>
              Check back regularly to see your latest health metrics and trends.
            </Text>
            <Pressable 
              style={styles.modalCloseButton}
              onPress={() => setShowInfoModal(false)}
            >
              <Text style={styles.modalCloseText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <View style={styles.greetingContainer}>
        <View style={styles.greetingContent}>
          <Text style={styles.greetingText}>Hi</Text>
          <Text style={styles.nameText}>{route.params?.userinfo?.name || "User"}</Text>
        </View>
        <Pressable style={styles.profileButton} onPress={() => navigation.navigate('Profile', {userinfo: route.params?.userinfo})}>
          <Text style={styles.profileButtonText}>Profile</Text>
        </Pressable>
      </View>
      
      <View style={styles.timestampContainer}>
        <Text style={styles.timestampLabel}>Data Status:</Text>
        {userHealthData.combined.startTimeStamp > 0 ? (
          <Text style={styles.timestampValue}>
            {get_timestamp(userHealthData).toLocaleString()}
          </Text>
        ) : (
          <View style={styles.noDataContainer}>
            <Text style={styles.noDataText}>Recent Data Collected</Text>
            <Pressable style={styles.infoButton} onPress={() => setShowInfoModal(true)}>
              <Text style={styles.infoIcon}>ⓘ</Text>
            </Pressable>
          </View>
        )}
      </View>

      <ScrollView 
        style={styles.healthcardsScrollContainer}
        contentContainerStyle={styles.healthcardsContainer}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      >
        <Card 
          healthName="Systolic BP"
          value={userHealthData.blood_pressure.systolicBloodPressure}
          onPress={() => navigation.navigate('SystolicBPDataView', {userHealthData})}
        />
        <Card 
          healthName="Diastolic BP"
          value={userHealthData.blood_pressure.diastolicBloodPressure}
          onPress={() => navigation.navigate('DiastolicBPDataView', {userHealthData})}
        />
        <Card

          healthName="Heart Rate"
          value={userHealthData.heart_rate.heartRate}
          onPress={() => navigation.navigate('HeartRate', {userHealthData})}
        />
        <Card 
          healthName="Blood Oxygen"
          value={userHealthData.combined.bloodOxygen}
          onPress={() => navigation.navigate('BloodOxygenDataView', {userHealthData})}
        />
        <Card 
          healthName="Temperature"
          value={userHealthData.combined.temperatureValid ? Number((userHealthData.combined.temperature * (9/5) + 32).toFixed(1)) : 0}
          onPress={() => navigation.navigate('TemperatureDataView', {userHealthData})}
        />
        <Card 
          healthName="Resperation Rate"
          value={userHealthData.combined.respirationRate}
          onPress={() => navigation.navigate('ResperationRateDataView', {userHealthData})}
        />
        <Card 
          healthName="HRV"
          value={userHealthData.combined.hrv}
          onPress={() => navigation.navigate('HRVDataView', {userHealthData})}
        />
        <Card 
          healthName="Blood Glucose"
          value={userHealthData.combined.bloodGlucose}
          onPress={() => navigation.navigate('BloodGlucoseView', {userHealthData})}
        />

      </ScrollView>
    </View>
  );
}