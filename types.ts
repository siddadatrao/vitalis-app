
export interface FormData {
    name: string;
    email: string;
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