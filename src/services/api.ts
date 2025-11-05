import { API_URL, API_ENDPOINTS } from '../config/api';

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface RegisterData {
  email: string;
  password: string;
  name: string;
  gender?: string;
  activityLevel?: string;
  referralSource?: string;
  height?: string;
  weight?: string;
  goal?: string;
  weightFluctuation?: string;
  dietType?: string;
  targetWeight?: string;
  speed?: string;
}

interface LoginData {
  email: string;
  password: string;
}

interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

class ApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_URL;
  }

  /**
   * Общий метод для выполнения запросов
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      
      console.log('API Request:', {
        url,
        method: options.method || 'GET',
        hasBody: !!options.body
      });
      
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      console.log('API Response status:', response.status);

      let data;
      try {
        data = await response.json();
        console.log('API Response data:', data);
      } catch (jsonError) {
        console.error('Failed to parse JSON response:', jsonError);
        return {
          success: false,
          error: 'Сервер вернул некорректный ответ',
        };
      }

      if (!response.ok) {
        const errorMessage = data.message || data.error || `HTTP ${response.status}`;
        console.error('API Error response:', errorMessage);
        return {
          success: false,
          error: Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      console.error('API Exception:', error);
      
      // Проверяем конкретные типы ошибок
      if (error.message?.includes('Network request failed')) {
        return {
          success: false,
          error: 'Не удалось подключиться к серверу. Проверьте, что бэкенд запущен на http://localhost:3000',
        };
      }
      
      return {
        success: false,
        error: error.message || 'Ошибка подключения к серверу',
      };
    }
  }

  /**
   * Регистрация нового пользователя
   */
  async register(userData: RegisterData): Promise<ApiResponse<AuthResponse>> {
    return this.request<AuthResponse>(API_ENDPOINTS.REGISTER, {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  /**
   * Вход пользователя
   */
  async login(credentials: LoginData): Promise<ApiResponse<AuthResponse>> {
    return this.request<AuthResponse>(API_ENDPOINTS.LOGIN, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  /**
   * Получение профиля пользователя
   */
  async getProfile(token: string): Promise<ApiResponse> {
    return this.request(API_ENDPOINTS.PROFILE, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  /**
   * Обновление профиля пользователя
   */
  async updateProfile(token: string, profileData: Partial<RegisterData>): Promise<ApiResponse> {
    return this.request(API_ENDPOINTS.PROFILE, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profileData),
    });
  }

  /**
   * Вход через Google (mobile)
   */
  async googleSignIn(idToken: string): Promise<ApiResponse<AuthResponse>> {
    return this.request<AuthResponse>(API_ENDPOINTS.GOOGLE_MOBILE, {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
  }
}

export const apiService = new ApiService();
export type { RegisterData, LoginData, AuthResponse, ApiResponse };

