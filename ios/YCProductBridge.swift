//
//  YCProductBridge.swift
//  vitalis
//
//  Created by Sidd Adatrao on 5/1/25.
//

import Foundation
import YCProductSDK
import CoreBluetooth


func convertHR(_ Obj: YCHealthDataHeartRate) -> [String: Any] {
    return [
        "startTimeStamp": Obj.startTimeStamp,
        "mode": Obj.mode.rawValue,
        "heartRate": Obj.heartRate,
        "toString": Obj.toString
    ]
}

func convertBP(_ Obj: YCHealthDataBloodPressure) -> [String: Any] {
    return [
        "startTimeStamp": Obj.startTimeStamp,
        "mode": Obj.mode.rawValue,
        "systolicBloodPressure": Obj.systolicBloodPressure,
        "diastolicBloodPressure": Obj.diastolicBloodPressure,
        "toString": Obj.toString
    ]
}

func convertCombined_data(_ Obj: YCHealthDataCombinedData) -> [String: Any] {
    return [
        "startTimeStamp": Obj.startTimeStamp,
        "step": Obj.step,
        "heartRate": Obj.heartRate,
        "systolicBloodPressure": Obj.systolicBloodPressure,
        "diastolicBloodPressure": Obj.diastolicBloodPressure,
        "bloodOxygen": Obj.bloodOxygen,
        "respirationRate": Obj.respirationRate,
        "hrv": Obj.hrv,
        "cvrr": Obj.cvrr,
        "temperature": Obj.temperature,
        "temperatureValid": Obj.temperatureValid,
        "fat": Obj.fat,
        "bloodGlucose": Obj.bloodGlucose,
        "toString": Obj.toString
    ]
}

@objc(YCProductBridge)
class YCProductBridge: NSObject {
  
  private var foundDevices: [CBPeripheral] = []
  private var isScanning = false

//  @objc
//  func scanForDevices(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
//    print("Starting scanning")
//    YCProduct.scanningDevice(delayTime: 3.0) { [weak self] devices, error in
//      guard let self = self else { return }
//      self.foundDevices = devices
//
//      let result = devices.map {
//        [
//          "name": $0.name ?? "Unknown",
//          "uuid": $0.identifier.uuidString
//        ]
//      }
//      resolver(result)
//    }
//  }
  @objc
  func scanForDevices(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    print("Scan starting")
    
    // Simple flag to prevent multiple calls
    if isScanning {
      rejecter("BUSY", "Scan already in progress", nil)
      return
    }
    
    isScanning = true
    
    DispatchQueue.main.asyncAfter(deadline: .now() + 3.0) {
      YCProduct.scanningDevice(delayTime: 3.0) { [weak self] devices, error in
        guard let self = self else { return }
        
        // Only resolve if still scanning (prevents multiple resolves)
        guard self.isScanning else { return }
        
        self.isScanning = false
        self.foundDevices = devices
        
        let result = devices.map {
          [
            "name": $0.name ?? "Unknown",
            "uuid": $0.identifier.uuidString
          ]
        }
        print(result)
        resolver(result)
      }
    }
  }

  @objc
  func connectToDevice(_ uuidString: String, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    guard let peripheral = foundDevices.first(where: { $0.identifier.uuidString == uuidString }) else {
      rejecter("NO_DEVICE", "No device with UUID \(uuidString)", nil)
      return
    }

    YCProduct.connectDevice(peripheral) { state, _ in
      resolver(state.rawValue)
    }
  }
  
  @objc
  func fetchCombined(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.queryHealthData(dataType: .combinedData) { state, rsp in
      guard state == .succeed,
            let arr = rsp as? [YCHealthDataCombinedData]
            else {
        rejecter("NO_DATA", "No combined data availabe", nil)
        return
      }
      let dictList = arr.map { convertCombined_data($0) }
      resolver(dictList)
    }
  }
  
  @objc
  func fetchHeartRate(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.queryHealthData(dataType: .heartRate) { state, rsp in
      guard state == .succeed,
            let arr = rsp as? [YCHealthDataHeartRate]
            else {
        rejecter("NO_DATA", "No heart rate data", nil)
        return
      }
      
      let dictList = arr.map { convertHR($0) }
      resolver(dictList)
    }
  }
  
  @objc
  func fetchBloodPressure(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.queryHealthData(dataType: .bloodPressure) { state, rsp in
      guard state == .succeed,
            let arr = rsp as? [YCHealthDataBloodPressure]
            else {
        rejecter("NO_DATA", "No blood pressure data", nil)
        return
      }
      let dictList = arr.map { convertBP($0) }
      resolver(dictList)
    }
  }
  
  @objc
  func setDeviceHealthMonitoringMode(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.setDeviceHealthMonitoringMode(isEnable: true, interval: 30) {
        state, response in
        
      if state == .succeed {
        print("success")
      } else {
        print("Setting device health monitoring mode failed")
      }
      resolver(response)
    }
  }
  
  @objc
  func delete_data(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.deleteHealthData(dataType: YCDeleteHealthDataType.combinedData) { state, rsp in
      if state == .succeed {
        print("Delete succeed")
      } else {
        print("Delete failed")
      }
    }
    
    YCProduct.deleteHealthData(dataType: YCDeleteHealthDataType.bloodPressure) { state, rsp in
      if state == .succeed {
        print("Delete succeed")
      } else {
        print("Delete failed")
      }
    }
    
    YCProduct.deleteHealthData(dataType: YCDeleteHealthDataType.heartRate) { state, rsp in
      if state == .succeed {
        print("Delete succeed")
      } else {
        print("Delete failed")
      }
    }
  }
  
  @objc
  func currentPeripheral(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
      // Add small delay to let Core Bluetooth stabilize after foreground
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
          guard let device = YCProduct.shared.currentPeripheral else {
              print("No previously connected device")
              resolver(nil)
              return
          }
          
          // Check if device is still connected
          guard device.state != .disconnected else {
              print("Device disconnected during background")
              resolver(nil)
              return
          }
          
          let deviceInfo = [
              "identifier": device.identifier.uuidString,
              "name": device.name ?? "Unknown Device",
              "state": device.state.rawValue
          ]
          resolver(deviceInfo)
      }
  }
}
