import { userInfo } from "../types";

export interface simple_blood_pressure {
    startTimeStamp: number;
    mode: string;
    systolicBloodPressure: number;
    diastolicBloodPressure: number;
}

export interface heart_rate {
    startTimeStamp: number;
    mode: string;
    heartRate: number;

}

export interface combined_data {
    startTimeStamp: number;
    step: number;
    systolicBloodPressure: number;
    diastolicBloodPressure: number;
    bloodOxygen: number;
    respirationRate: number;
    hrv: number;
    cvrr: number;
    temperature: number;
    temperatureValid: boolean;
    fat: number;
    bloodGlucose: number;
}


export interface user_data {
    user_data_field: userInfo;
    heart_rate: heart_rate;
    blood_pressure: simple_blood_pressure;
    combined: combined_data;
}

export const EmptyUserData = (): user_data => ({
    user_data_field: {name: '', user_id: ''},
    heart_rate: {startTimeStamp: 0, mode: '', heartRate: 0},
    blood_pressure: {startTimeStamp: 0, mode: '', systolicBloodPressure: 0, diastolicBloodPressure: 0},
    combined: {
      startTimeStamp: 0,
      step: 0,
      systolicBloodPressure: 0,
      diastolicBloodPressure: 0,
      bloodOxygen: 0,
      respirationRate: 0,
      hrv: 0,
      cvrr: 0,
      temperature: 0,
      temperatureValid: false,
      fat: 0,
      bloodGlucose: 0
    }
  });

export const get_timestamp = (data: user_data): Date => {
  const timestamp = data.combined.startTimeStamp;
  return new Date(timestamp * 1000);
};