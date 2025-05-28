export interface simple_blood_pressure {
    startTimeStamp: string;
    mode: string;
    systolicBloodPressure: number;
    diastolicBloodPressure: number;
}

export interface heart_rate {
    startTimeStamp: string;
    mode: string;
    heartRate: number;
}

export interface combined_data {
    startTimeStamp: string;
    step: number;
    empty1: number;
    empty2: number;
    empty3: number;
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

export interface FormData {
    name: string;
    email: string;
    phone: string;
    password: string;
};

export interface userInfo {
    name: string;
    user_id: string;
}

export interface GetDataParams {
    column_name: string;
    time_range: string;
    user_id: string;
    limit?: number;
  }