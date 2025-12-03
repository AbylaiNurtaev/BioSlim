import { API_URL, API_ENDPOINTS } from '../config/api';

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface RegisterData {
  phone: string;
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
  phone: string;
}

interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    phone: string;
    name: string;
    email?: string; // Опционально, для совместимости
  };
}

export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface NutritionLogInput {
  date: string; // YYYY-MM-DD
  mealType: MealType;
  mealName: string;
  grams: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber?: number;
  sugar?: number;
  notes?: string;
}

export interface NutritionEntry extends NutritionLogInput {
  _id: string;
  userId?: string;
  dateKey?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NutritionTotals {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  grams: number;
  fiber?: number;
  sugar?: number;
}

export interface NutritionDailyData {
  date: string;
  totals: NutritionTotals;
  meals: Record<MealType, NutritionEntry[]>;
  entries: NutritionEntry[];
}

export interface NutritionStatsData {
  totalEntries: number;
  totalCalories: number;
  totalProtein: number;
  totalFat: number;
  totalCarbs: number;
  totalGrams: number;
  averageCaloriesPerDay: number;
  mealsPerType: Record<MealType, number>;
}

export interface DailyCaloriesData {
  date: string;
  totalCalories: number;
}

export interface BodyTransformResponseMeta {
  direction: string;
  deltaKg: number;
}

export interface BodyTransformResponse {
  data: string; // base64_png
  meta: BodyTransformResponseMeta;
}

export interface DeviceAuthorizationRequest {
  token: string;
  platform: 'ios' | 'android' | 'web';
  provider?: string;
  locale?: string;
  timeZone?: string;
  breakfastTime?: string;
  lunchTime?: string;
  dinnerTime?: string;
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
        const responseText = await response.text();
        
        // Проверяем, не HTML ли это (обычно начинается с <)
        if (responseText.trim().startsWith('<')) {
          console.error('Server returned HTML instead of JSON. Response preview:', responseText.substring(0, 500));
          // Пытаемся извлечь полезную информацию из HTML
          const titleMatch = responseText.match(/<title[^>]*>([^<]+)<\/title>/i);
          const errorMatch = responseText.match(/<h1[^>]*>([^<]+)<\/h1>/i) || responseText.match(/<p[^>]*>([^<]+)<\/p>/i);
          const errorMessage = titleMatch?.[1] || errorMatch?.[1] || `HTTP ${response.status}`;
          
          return {
            success: false,
            error: `Сервер вернул ошибку: ${errorMessage}. Возможно, проблема на стороне сервера или неправильный URL.`,
          };
        }
        
        // Если ответ пустой, но статус OK - возвращаем пустой объект
        if (!responseText.trim()) {
          return {
            success: true,
            data: {} as T,
          };
        }
        
        // Пытаемся распарсить как JSON
        data = JSON.parse(responseText);
        console.log('API Response data:', data);
      } catch (jsonError: any) {
        console.error('Failed to parse JSON response:', jsonError);
        // Если это была ошибка парсинга, но мы уже прочитали текст выше
        // (это не должно произойти, но на всякий случай)
        return {
          success: false,
          error: `Ошибка обработки ответа сервера (HTTP ${response.status}). Сервер вернул некорректные данные.`,
        };
      }

      if (!response.ok) {
        const errorMessage = data.message || data.error || `HTTP ${response.status}`;
        // Не логируем 404 ошибки как критические (эндпоинт может не существовать)
        if (response.status === 404) {
          console.log('API endpoint not found (404):', endpoint);
        } else {
        console.error('API Error response:', errorMessage);
        }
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
  async updateProfile(token: string, profileData: Partial<RegisterData>): Promise<ApiResponse<{ message: string; user: any }>> {
    return this.request<{ message: string; user: any }>(API_ENDPOINTS.UPDATE_PROFILE, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profileData),
    });
  }

  /**
   * Регистрация устройства для push-уведомлений
   */
  async registerDeviceAuthorization(
    authToken: string,
    payload: DeviceAuthorizationRequest
  ): Promise<ApiResponse> {
    return this.request(API_ENDPOINTS.NOTIFICATIONS_DEVICE_AUTH, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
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

  /**
   * Отправка кода через WhatsApp
   */
  async sendWhatsAppCode(profileId: string, apiKey: string, clientNumber: string): Promise<ApiResponse<{ code: string }>> {
    // Используем внешний URL для WhatsApp API
    const whatsappApiUrl = 'https://evolution-send-text-message-api-calify-production.up.railway.app';
    
    // Убеждаемся, что номер в правильном формате (7XXXXXXXXXX - 11 цифр)
    let formattedNumber = clientNumber.replace(/\D/g, ''); // Убираем все нецифровые символы
    if (formattedNumber.startsWith('8')) {
      formattedNumber = '7' + formattedNumber.slice(1);
    }
    if (!formattedNumber.startsWith('7')) {
      formattedNumber = '7' + formattedNumber;
    }
    // Ограничиваем до 11 цифр
    formattedNumber = formattedNumber.slice(0, 11);
    
    console.log('Sending WhatsApp code:', {
      url: `${whatsappApiUrl}/send-wa-code`,
      profile_id: profileId,
      client_number: formattedNumber,
      instance_name: 'Wa calify',
    });
    
    try {
      const response = await fetch(`${whatsappApiUrl}/send-wa-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          profile_id: profileId,
          api_key: apiKey,
          client_number: formattedNumber,
          instance_name: 'Wa calify',
        }),
      });

      const data = await response.json();
      
      console.log('WhatsApp API response:', {
        status: response.status,
        ok: response.ok,
        data: data,
      });

      if (!response.ok) {
        return {
          success: false,
          error: data.message || data.error || `Failed to send WhatsApp code (${response.status})`,
        };
      }

      return {
        success: true,
        data: data,
      };
    } catch (error: any) {
      console.error('WhatsApp API error:', error);
      return {
        success: false,
        error: error.message || 'Failed to send WhatsApp code',
      };
    }
  }

  /**
   * Анализ еды по фотографии
   */
  async analyzeFoodImage(token: string, base64Image: string): Promise<ApiResponse<FoodAnalysisResponse>> {
    return this.request<FoodAnalysisResponse>(API_ENDPOINTS.FOOD_ANALYZE, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ image: base64Image }),
    });
  }

  /**
   * Анализ еды по текстовому описанию
   */
  async analyzeFoodText(token: string, description: string): Promise<ApiResponse<FoodAnalysisResponse>> {
    return this.request<FoodAnalysisResponse>(API_ENDPOINTS.FOOD_ANALYZE_TEXT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ description }),
    });
  }

  /**
   * Рецепты из продуктов по фото
   */
  async getRecipesFromImage(
    token: string,
    base64Image: string,
    options?: { goal?: string; dietType?: string; mealType?: MealType; text?: string }
  ): Promise<ApiResponse<{ detectedIngredients: any[]; recipes: any[] }>> {
    const body: any = {};

    if (base64Image) {
      body.image = base64Image;
    }

    if (options?.text) {
      body.text = options.text;
    }

    if (options?.goal) body.goal = options.goal;
    if (options?.dietType) body.dietType = options.dietType;
    if (options?.mealType) body.mealType = options.mealType;

    return this.request<{ detectedIngredients: any[]; recipes: any[] }>(API_ENDPOINTS.FOOD_RECIPES_FROM_IMAGE, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  }

  /**
   * Создать/Обновить запись wellness за день
   */
  async logWellness(token: string, data: WellnessLogData): Promise<ApiResponse<WellnessLogResponse>> {
    return this.request<WellnessLogResponse>(API_ENDPOINTS.WELLNESS_LOG, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
  }

  /**
   * Получить запись за конкретный день
   */
  async getWellnessByDate(token: string, date: string): Promise<ApiResponse<WellnessLog>> {
    return this.request<WellnessLog>(API_ENDPOINTS.WELLNESS_LOG_BY_DATE(date), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  /**
   * Получить последние записи
   */
  async getRecentWellness(token: string, limit: number = 7): Promise<ApiResponse<WellnessRecentResponse>> {
    return this.request<WellnessRecentResponse>(`${API_ENDPOINTS.WELLNESS_RECENT}?limit=${limit}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  /**
   * Добавить запись о питании
   */
  async addNutritionEntry(token: string, data: NutritionLogInput): Promise<ApiResponse<NutritionEntry>> {
    const response = await this.request<{ success: boolean; message?: string; data: NutritionEntry }>(
      API_ENDPOINTS.NUTRITION_LOG,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const entry: NutritionEntry = payload?.data || payload;

    return {
      success: true,
      data: entry,
      message: payload?.message,
    };
  }

  /**
   * Получить питание за день
   */
  async getNutritionByDate(token: string, date: string): Promise<ApiResponse<NutritionDailyData | null>> {
    const response = await this.request<{ success: boolean; data: NutritionDailyData | null }>(
      API_ENDPOINTS.NUTRITION_BY_DATE(date),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const dailyData: NutritionDailyData | null = payload?.data ?? payload ?? null;

    return {
      success: true,
      data: dailyData,
    };
  }

  /**
   * Получить калории за последние дни
   */
  async getDailyCalories(token: string, days: number = 10): Promise<ApiResponse<DailyCaloriesData[]>> {
    const endpoint = API_ENDPOINTS.NUTRITION_CALORIES_DAILY(days);
    
    const response = await this.request<{ success: boolean; data: DailyCaloriesData[] }>(
      endpoint,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return {
        success: false,
        error: response.error || 'Failed to load daily calories',
        data: [],
      };
    }

    const payload: any = response.data;
    const caloriesData: DailyCaloriesData[] = Array.isArray(payload?.data) 
      ? payload.data 
      : Array.isArray(payload) 
        ? payload 
        : [];

    return {
      success: true,
      data: caloriesData,
    };
  }

  /**
   * Трансформация тела (новый эндпоинт /body/transform)
   */
  async transformBody(
    token: string,
    payload: { imageBase64: string; currentWeight: number; weightDelta: number; style?: string }
  ): Promise<ApiResponse<BodyTransformResponse>> {
    const response = await this.request<{ success: boolean; data: string; meta: BodyTransformResponseMeta }>(
      API_ENDPOINTS.BODY_TRANSFORM,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.success) {
      return response as ApiResponse<BodyTransformResponse>;
    }

    const raw: any = response.data;
    const data = raw?.data ?? raw;

    return {
      success: true,
      data: {
        data: data,
        meta: raw.meta,
      },
    };
  }

  /**
   * Получить записи за период
   */
  async getNutritionRange(
    token: string,
    startDate: string,
    endDate: string
  ): Promise<ApiResponse<{ count: number; data: NutritionEntry[] }>> {
    const response = await this.request<{ success: boolean; count: number; data: NutritionEntry[] }>(
      `${API_ENDPOINTS.NUTRITION_RANGE}?startDate=${startDate}&endDate=${endDate}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: {
        count: payload?.count ?? payload?.data?.length ?? 0,
        data: payload?.data || [],
      },
    };
  }

  /**
   * Получить статистику за период
   */
  async getNutritionStats(
    token: string,
    startDate: string,
    endDate: string
  ): Promise<ApiResponse<NutritionStatsData>> {
    const response = await this.request<{ success: boolean; data: NutritionStatsData }>(
      `${API_ENDPOINTS.NUTRITION_STATS}?startDate=${startDate}&endDate=${endDate}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const stats: NutritionStatsData = payload?.data || payload;

    return {
      success: true,
      data: stats,
    };
  }

  /**
   * Обновить запись о питании
   */
  async updateNutritionEntry(
    token: string,
    id: string,
    data: Partial<NutritionLogInput>
  ): Promise<ApiResponse<NutritionEntry>> {
    const response = await this.request<{ success: boolean; message?: string; data: NutritionEntry }>(
      API_ENDPOINTS.NUTRITION_LOG_ENTRY(id),
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const entry: NutritionEntry = payload?.data || payload;

    return {
      success: true,
      data: entry,
      message: payload?.message,
    };
  }

  /**
   * Удалить запись о питании
   */
  async deleteNutritionEntry(token: string, id: string): Promise<ApiResponse<{ message?: string }>> {
    const response = await this.request<{ success: boolean; message?: string }>(
      API_ENDPOINTS.NUTRITION_LOG_ENTRY(id),
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      message: payload?.message,
    };
  }

  /**
   * Генерация тренировки
   */
  async generateWorkout(
    token: string,
    data: WorkoutGenerateRequest
  ): Promise<ApiResponse<WorkoutGenerateResponse>> {
    const response = await this.request<WorkoutGenerateResponse>(
      API_ENDPOINTS.WORKOUT_GENERATE,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: payload?.data || payload,
      message: payload?.message,
    };
  }

  /**
   * Получить тренировку на конкретную дату
   */
  async getWorkoutByDate(
    token: string,
    date: string // YYYY-MM-DD
  ): Promise<ApiResponse<WorkoutByDateResponse>> {
    const response = await this.request<WorkoutByDateResponse>(
      API_ENDPOINTS.WORKOUT_BY_DATE(date),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Получить тренировку по месяцу и дню
   */
  async getWorkoutByMonthDay(
    token: string,
    month: string, // YYYY-MM
    day: number
  ): Promise<ApiResponse<WorkoutByDateResponse>> {
    const response = await this.request<WorkoutByDateResponse>(
      API_ENDPOINTS.WORKOUT_BY_MONTH_DAY(month, day),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Получить упражнения на конкретный день (новый endpoint)
   */
  async getWorkoutExercisesByDate(
    token: string,
    date: string // YYYY-MM-DD
  ): Promise<ApiResponse<WorkoutByDateResponse>> {
    const response = await this.request<WorkoutByDateResponse>(
      API_ENDPOINTS.WORKOUT_EXERCISES_BY_DATE(date),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Прогресс активного плана тренировок
   */
  async getWorkoutProgress(token: string): Promise<ApiResponse<WorkoutProgress>> {
    const response = await this.request<{ success?: boolean; data?: WorkoutProgress }>(
      API_ENDPOINTS.WORKOUT_PROGRESS,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Получить список друзей
   */
  async getFriends(token: string): Promise<ApiResponse<FriendData[]>> {
    const response = await this.request<{ success?: boolean; data?: FriendData[]; friends?: FriendData[] }>(
      API_ENDPOINTS.FRIENDS,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    let rawFriends = payload?.friends || payload?.data || payload || [];
    
    // Если это не массив, пытаемся преобразовать
    if (!Array.isArray(rawFriends)) {
      if (rawFriends && typeof rawFriends === 'object') {
        rawFriends = [rawFriends];
      } else {
        rawFriends = [];
      }
    }

    // Маппим данные из API в формат FriendData
    const friends: FriendData[] = rawFriends.map((friend: any, index: number) => {
      // Преобразуем workoutsProgressLabel в planProgress
      let planProgress: FriendPlanProgress | string = '0/0';
      if (friend.workoutsProgressLabel) {
        planProgress = friend.workoutsProgressLabel;
      } else if (friend.workoutsCompleted !== undefined && friend.workoutsTotal !== undefined) {
        planProgress = {
          completed: friend.workoutsCompleted || 0,
          total: friend.workoutsTotal || 0,
        };
      }

      return {
        id: friend.userId || friend.id || `friend-${index}`,
        name: friend.name || 'Без имени',
        goal: friend.goal || 'не указана',
        currentWeight: friend.currentWeight || null,
        targetWeight: friend.targetWeight || null,
        caloriesPerDay: friend.dailyCalories || friend.caloriesPerDay || 0,
        planProgress,
      };
    });

    return {
      success: true,
      data: friends,
    };
  }

  /**
   * Получить реферальную ссылку
   */
  async getFriendsReferralLink(token: string): Promise<ApiResponse<ReferralLinkResponse>> {
    const response = await this.request<{ success?: boolean; data?: ReferralLinkResponse }>(
      API_ENDPOINTS.FRIENDS_REFERRAL_LINK,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Принять приглашение по коду
   */
  async acceptFriendInvite(token: string, code: string): Promise<ApiResponse<{ message?: string }>> {
    return this.request<{ success?: boolean; data?: { message?: string }; message?: string }>(
      API_ENDPOINTS.FRIENDS_ACCEPT,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ referralCode: code }),
      }
    );
  }

  /**
   * Логировать потребление воды
   */
  async logHydration(token: string, data: HydrationLogInput): Promise<ApiResponse<any>> {
    console.log('🌐 API logHydration - URL:', `${this.baseUrl}${API_ENDPOINTS.HYDRATION_LOG}`);
    console.log('🌐 API logHydration - Data:', JSON.stringify(data));
    const result = await this.request(API_ENDPOINTS.HYDRATION_LOG, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    console.log('🌐 API logHydration - Response:', JSON.stringify(result, null, 2));
    return result;
  }

  /**
   * Получить данные о гидратации за день
   */
  async getHydrationDaily(token: string, date?: string): Promise<ApiResponse<HydrationDailyResponse>> {
    const endpoint = date ? API_ENDPOINTS.HYDRATION_BY_DATE(date) : API_ENDPOINTS.HYDRATION_DAILY;
    console.log('🌐 API getHydrationDaily - URL:', `${this.baseUrl}${endpoint}`);
    console.log('🌐 API getHydrationDaily - Date:', date || 'today');
    const result = await this.request<HydrationDailyResponse>(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('🌐 API getHydrationDaily - Response:', JSON.stringify(result, null, 2));
    return result;
  }

  /**
   * Получить тренировки текущей недели
   */
  async getWorkoutWeek(
    token: string,
    month?: string // YYYY-MM, опционально
  ): Promise<ApiResponse<WorkoutWeekResponse>> {
    const endpoint = month 
      ? API_ENDPOINTS.WORKOUT_WEEK_BY_MONTH(month)
      : API_ENDPOINTS.WORKOUT_WEEK;
    
    const response = await this.request<WorkoutWeekResponse>(
      endpoint,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Сохранить результаты тренировки
   */
  async completeWorkout(
    token: string,
    date: string,
    data: WorkoutCompleteRequest
  ): Promise<ApiResponse<{ message: string; success: boolean }>> {
    return this.request<{ message: string; success: boolean }>(
      API_ENDPOINTS.WORKOUT_COMPLETE(date),
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );
  }

  /**
   * Получить историю упражнения
   */
  async getExerciseHistory(
    token: string,
    exerciseTitle: string,
    limit: number = 10
  ): Promise<ApiResponse<ExerciseHistoryResponse>> {
    const endpoint = `${API_ENDPOINTS.WORKOUT_EXERCISE_HISTORY(exerciseTitle)}?limit=${limit}`;
    return this.request<ExerciseHistoryResponse>(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  /**
   * Получить максимальный вес для упражнения
   */
  async getExerciseMaxWeight(
    token: string,
    exerciseTitle: string
  ): Promise<ApiResponse<MaxWeightResponse>> {
    return this.request<MaxWeightResponse>(
      API_ENDPOINTS.WORKOUT_EXERCISE_MAX_WEIGHT(exerciseTitle),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  }

  /**
   * Получить последнюю тренировку для упражнения
   */
  async getExerciseLastWorkout(
    token: string,
    exerciseTitle: string
  ): Promise<ApiResponse<LastWorkoutResponse>> {
    return this.request<LastWorkoutResponse>(
      API_ENDPOINTS.WORKOUT_EXERCISE_LAST(exerciseTitle),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  }

  /**
   * Получить статистику упражнения
   */
  async getExerciseStats(
    token: string,
    exerciseTitle: string
  ): Promise<ApiResponse<ExerciseStatsResponse>> {
    return this.request<ExerciseStatsResponse>(
      API_ENDPOINTS.WORKOUT_EXERCISE_STATS(exerciseTitle),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  }
}

// Типы для анализа еды
export interface NutritionFacts {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  sugar: string;
  sodium: string;
  cholesterol: string;
}

export interface FoodAnalysis {
  identifiedFood: string;
  portionSize: string;
  recognizedServingSize: string;
  nutritionFactsPerPortion: NutritionFacts;
  nutritionFactsPer100g: NutritionFacts;
  additionalNotes: string[];
}

export interface FoodAnalysisResponse {
  foodAnalysis: FoodAnalysis;
}

// Типы для Wellness API
export interface WellnessLogData {
  date: string; // YYYY-MM-DD
  sleepHours: string;
  stressLevel: 'низкий' | 'средний' | 'высокий';
  notes?: string;
}

export interface WellnessLog {
  _id: string;
  userId: string;
  date: string;
  sleepHours: string;
  stressLevel: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WellnessLogResponse {
  message: string;
  data: WellnessLog;
}

export interface WellnessRecentResponse {
  count: number;
  data: WellnessLog[];
}

// Типы для генерации тренировок
export interface WorkoutGenerateRequest {
  gender: 'male' | 'female';
  level: 'beginner' | 'intermediate' | 'advanced';
  goal: 'muscle_gain' | 'weight_loss' | 'maintenance';
  muscleFocus: string[]; // массив групп мышц, например, ['back', 'legs', 'chest']
  location: 'home' | 'gym'; // Сервер принимает только 'gym' или 'home'
  availableEquipment: string[];
  exercisesCount: number;
  workoutFrequency?: number; // количество тренировок в неделю (1-7)
  month?: string; // YYYY-MM, опционально
}

export interface WorkoutExercise {
  id: string;
  name: string;
  description?: string;
  sets: number;
  reps: string;
  rest?: string;
  tempo?: string;
  equipment?: string;
  tips?: string[];
}

export interface GeneratedWorkout {
  id: string;
  day: string;
  label: string;
  focus?: string;
  duration: string;
  intensity: string;
  calories: number;
  exercises: WorkoutExercise[];
  isRest?: boolean;
}

export interface WorkoutGenerateResponse {
  workouts: GeneratedWorkout[];
  message?: string;
}

// Типы для получения тренировки по дате
export interface WorkoutExerciseDuration {
  type: 'reps' | 'time' | 'distance';
  value: number;
}

export interface WorkoutDayExercise {
  id: number;
  title: string;
  muscleGroup: string;
  equipment: string;
  video: string;
  duration: WorkoutExerciseDuration;
  description?: string;
}

export interface WorkoutByDateResponse {
  day: number;
  date: string; // YYYY-MM-DD
  workoutTitle: string;
  focus: string;
  level: string;
  duration?: number; // Длительность в минутах (опционально, может быть в новом endpoint)
  exercises: WorkoutDayExercise[];
}

// Типы для получения тренировок недели
export interface WeekWorkout {
  day: number;
  date: string; // YYYY-MM-DD
  workoutTitle: string;
  focus: string;
  level: string;
  exercises: WorkoutDayExercise[];
}

export interface WorkoutWeekResponse {
  week: number;
  startDay: number;
  endDay: number;
  workouts: WeekWorkout[];
}

export interface FriendPlanProgress {
  completed: number;
  total: number;
}

export interface FriendData {
  id: string;
  name: string;
  goal: string;
  currentWeight: number | null;
  targetWeight: number | null;
  caloriesPerDay: number;
  planProgress: FriendPlanProgress | string;
}

export interface ReferralLinkResponse {
  code: string;
  link?: string;
  url?: string;
}

export interface WorkoutProgress {
  completed: number;
  total: number;
}

export interface HydrationLogInput {
  amountMl: number;
  date?: string; // опционально, если не передать - будет сегодня
}

export interface HydrationDailyResponse {
  userId: string;
  date: string;
  totalWaterMl: number;
  _id?: string;
  updatedAt?: string;
  createdAt?: string;
}

// Типы для сохранения результатов тренировки
export interface WorkoutSet {
  setNumber: number;
  reps: number;
  weight: number;
  completed: boolean;
}

export interface WorkoutExerciseComplete {
  exerciseId: number;
  exerciseTitle: string;
  sets: WorkoutSet[];
}

export interface WorkoutCompleteRequest {
  completed: boolean;
  exercises: WorkoutExerciseComplete[];
}

export interface ExerciseHistoryEntry {
  date: string;
  sets: WorkoutSet[];
  exerciseTitle: string;
}

export interface ExerciseHistoryResponse {
  history: ExerciseHistoryEntry[];
}

export interface MaxWeightResponse {
  maxWeight: number;
  date: string;
  exerciseTitle: string;
}

export interface LastWorkoutResponse {
  date: string;
  sets: WorkoutSet[];
  exerciseTitle: string;
}

export interface ExerciseStatsResponse {
  totalWorkouts: number;
  maxWeight: number;
  averageWeight: number;
  totalSets: number;
  exerciseTitle: string;
}

export const apiService = new ApiService();
export type {
  RegisterData,
  LoginData,
  AuthResponse,
  ApiResponse,
  NutritionLogInput,
  NutritionEntry,
  NutritionTotals,
  NutritionDailyData,
  NutritionStatsData,
};
export type { MealType };
export type {
  WorkoutGenerateRequest,
  WorkoutExercise,
  GeneratedWorkout,
  WorkoutGenerateResponse,
  WorkoutByDateResponse,
  WorkoutDayExercise,
  WorkoutExerciseDuration,
  WorkoutWeekResponse,
  WeekWorkout,
  FriendData,
  FriendPlanProgress,
  ReferralLinkResponse,
  WorkoutProgress,
  HydrationLogInput,
  HydrationDailyResponse,
  WorkoutSet,
  WorkoutExerciseComplete,
  WorkoutCompleteRequest,
  ExerciseHistoryEntry,
  ExerciseHistoryResponse,
  MaxWeightResponse,
  LastWorkoutResponse,
  ExerciseStatsResponse,
};

