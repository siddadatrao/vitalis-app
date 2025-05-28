//
//  YCProductBridge.swift
//  vitalis
//
//  Created by Sidd Adatrao on 5/1/25.
//

import Foundation
import YCProductSDK
import CoreBluetooth

@objc(YCProductBridge)
class YCProductBridge: NSObject {
  
  private var foundDevices: [CBPeripheral] = []

  @objc
  func scanForDevices(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.scanningDevice { [weak self] devices, error in
      guard let self = self else { return }
      self.foundDevices = devices

      let result = devices.map {
        [
          "name": $0.name ?? "Unknown",
          "uuid": $0.identifier.uuidString
        ]
      }
      resolver(result)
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
            let arr = rsp as? [YCHealthDataCombinedData],
            let last = arr.last else {
        rejecter("NO_DATA", "No combined data availabe", nil)
        return
      }
      resolver(last.toString)
    }
  }
  
  @objc
  func fetchHeartRate(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.queryHealthData(dataType: .heartRate) { state, rsp in
      guard state == .succeed,
            let arr = rsp as? [YCHealthDataHeartRate],
            let last = arr.last else {
        rejecter("NO_DATA", "No heart rate data", nil)
        return
      }
      resolver(last.toString)
    }
  }
  
  @objc
  func fetchBloodPressure(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.queryHealthData(dataType: .bloodPressure) { state, rsp in
      guard state == .succeed,
            let arr = rsp as? [YCHealthDataBloodPressure],
            let last = arr.last else {
        rejecter("NO_DATA", "No blood pressure data", nil)
        return
      }
      resolver(last.toString)
    }
  }
  
  @objc
  func setDeviceHealthMonitoringMode(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
    YCProduct.setDeviceHealthMonitoringMode(isEnable: true, interval: 5) {
        state, response in
        
      if state == .succeed {
        print("success")
      } else {
        print("fail")
      }
      resolver(response)
    }
  }
}
