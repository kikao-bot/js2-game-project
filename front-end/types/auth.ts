export interface User {
  id?: number;
  username: string;
  role: "ADMIN" | "USER" | string;
}

export interface LoginResponse {
  token: string;
  user?: User;
}

export interface RegisterResponse {
  message?: string;
  user?: User;
}