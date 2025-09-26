import { user_data, combined_data } from './devices/watch1';
import { GetDataParams } from './types';
import { getApp } from '@react-native-firebase/app';
import { getAuth } from '@react-native-firebase/auth';

export async function getUserToken(): Promise<string> {
    try {
        const token = await getAuth(getApp()).currentUser?.getIdToken();
        if (!token) {
            throw new Error("No user token found. User may not be logged in.");
        }
        return token;
    } catch (error) {
        console.error("Failed to get user token. Possible network issue or user not logged in.", error);
        throw new Error("Could not get user token. Please check your internet connection and login status.");
    }
}

export async function push_user_data(data: user_data[]): Promise<void> {

    const token = await getUserToken()

    const headers: Headers = new Headers()
    headers.set('Content-Type', 'application/json')
    headers.set('Accept', 'application/json')
    headers.set('Authorization', `Bearer ${token}`)

    const request_url = 'https://app.vitalis-pha.com/data/send'
  
    const request: RequestInfo = new Request(request_url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data)
    })
  
    // Send the request and print the response
    return fetch(request)
      .then(res => {
      })
}



export async function get_data(params: GetDataParams): Promise<any[]> {
  try {
    const token = await getUserToken()
    const { column_name, time_range, user_id, limit = 100 } = params;
    
    // Build query parameters
    const searchParams = new URLSearchParams({
      column_name,
      time_range,
      user_id,
      limit: limit.toString()
    });

    const request_url = `https://app.vitalis-pha.com/data/get?${searchParams.toString()}`;
    
    const headers: Headers = new Headers();
    headers.set('Content-Type', 'application/json');
    headers.set('Accept', 'application/json');
    headers.set('Authorization', `Bearer ${token}`)
    
    const response = await fetch(request_url, {
      method: 'GET',
      headers: headers
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const responseData = await response.json();
    
    // Ensure we return an array
    if (!Array.isArray(responseData)) {
      console.warn('API response is not an array, wrapping in array');
      return [responseData];
    }

    return responseData;
    
  } catch (error) {
    console.error('Error fetching data:', error);
    throw error;
  }
}
