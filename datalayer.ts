import { user_data, combined_data, GetDataParams } from './types';


export async function push_user_data(data: user_data): Promise<void> {
    const headers: Headers = new Headers()
    headers.set('Content-Type', 'application/json')
    headers.set('Accept', 'application/json')
    console.log(data)
    console.log("SENDINGTODB")

    const request_url = 'https://app.vitalis-pha.com/data/send'
  
    const request: RequestInfo = new Request(request_url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data)
    })
  
    // Send the request and print the response
    return fetch(request)
      .then(res => {
        //console.log("got response:", res)
      })
}



export async function get_data(params: GetDataParams): Promise<any[]> {
  try {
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

    console.log(`Retrieved ${responseData.length} records for ${column_name}`);
    return responseData;
    
  } catch (error) {
    console.error('Error fetching data:', error);
    throw error;
  }
}
