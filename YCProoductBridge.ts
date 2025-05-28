import { NativeModules } from 'react-native';

type YCProductBridgeType = {
    scanForDevices: () => Promise<{ name: string; uuid: string }[]>;
    connectToDevice: (uuid: string) => Promise<number>;
    fetchHeartRate: () => Promise<string>;
  };

export const YCProductBridge = NativeModules.YCProductBridge as YCProductBridgeType;
