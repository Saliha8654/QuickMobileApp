// ─────────────────────────────────────────────────────────────────────────────
// CONFIG — change BASE_URL to your server's IP before running
// ─────────────────────────────────────────────────────────────────────────────
export const BASE_URL = 'https://timeline-fri-bride-perhaps.trycloudflare.com/api';

// ─────────────────────────────────────────────────────────────────────────────
// Generic fetch helpers
// ─────────────────────────────────────────────────────────────────────────────
async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${path}`;
  console.log(`[API] Requesting: ${url}`, options.method || 'GET');
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    console.log(`[API] Status: ${res.status} for ${url}`);
    const json = await res.json();
    if (!res.ok) {
      console.error(`[API] Error Body:`, json);
      throw new Error(json.error || json.message || 'Request failed');
    }
    return json as T;
  } catch (err) {
    console.error(`[API] Fetch Error for ${url}:`, err);
    throw err;
  }
}

async function requestWithToken<T>(
  path: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  return request<T>(path, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────
export interface Product {
  id: number;
  class_id: number;
  name: string;
  price: number;
  expected_weight_g: number | null;
  inventory: number;
  image_url: string | null;
  barcode: string | null;
}

export interface CartItem {
  id: number;
  product_id: number;
  name: string;
  price: number;
  quantity: number;
  line_total: number;
  weight_verified: boolean;
  image_url: string | null;
  expected_weight_g: number | null;
}

export interface CartResponse {
  items: CartItem[];
  total: number;
}

export interface Detection {
  class: number;
  score: number;
  bbox: [number, number, number, number];
  barcode_value?: string;
  barcode_type?: string;
  barcode_verified?: boolean;
  product?: {
    id: number;
    name: string;
    price: number;
    expected_weight_g: number | null;
    inventory: number;
    image_url: string | null;
  };
}

export interface WeightVerification {
  ok: boolean;
  expected: number;
  measured: number;
  lower: number;
  upper: number;
}

export interface AdminInfo {
  id?: number;
  admin_id?: number;
  email: string;
  username: string;
}

export interface Transaction {
  id: number;
  timestamp: string;
  total_amount: number;
  payment_method: string | null;
  payment_status: string;
  details: string;
}

export interface Metrics {
  metrics: {
    total_sales: number;
    daily_transactions: number;
    low_stock_alerts: number;
    active_users: number;
  };
  charts: {
    sales_by_day: { date: string; sales: number }[];
    top_products: { name: string; count: number }[];
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCTS API
// ─────────────────────────────────────────────────────────────────────────────
export const productsApi = {
  list: (q?: string) =>
    request<Product[]>(`/products${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  create: (data: Partial<Product>) =>
    request<{ id: number }>('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ─────────────────────────────────────────────────────────────────────────────
// CART API
// ─────────────────────────────────────────────────────────────────────────────
export const cartApi = {
  get: () => request<CartResponse>('/cart'),

  add: (product_id: number, quantity = 1) =>
    request<{ message: string }>('/cart', {
      method: 'POST',
      body: JSON.stringify({ product_id, quantity }),
    }),

  update: (item_id: number, quantity: number) =>
    request<{ message: string }>(`/cart/${item_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),

  remove: (item_id: number) =>
    request<{ message: string }>(`/cart/${item_id}`, { method: 'DELETE' }),

  clear: () => request<{ message: string }>('/cart', { method: 'DELETE' }),

  checkout: () =>
    request<{ message: string; transaction_id: number; total: number }>(
      '/cart/checkout',
      { method: 'POST' }
    ),
};

// ─────────────────────────────────────────────────────────────────────────────
// WEIGHT API
// ─────────────────────────────────────────────────────────────────────────────
export const weightApi = {
  verify: (weight_g: number, expected_g: number, tolerance = 0.1) =>
    request<WeightVerification>('/weight/verify', {
      method: 'POST',
      body: JSON.stringify({ weight_g, expected_g, tolerance }),
    }),
};

export const weightSensorApi = {
  connect: (port?: string, baudrate = 9600) =>
    request<{ status: string; message: string }>('/weight_sensor/connect', {
      method: 'POST',
      body: JSON.stringify({ port, baudrate }),
    }),

  read: () =>
    request<{ weight_g: number; unit: string }>('/weight_sensor/read'),

  verifyCart: (tolerance = 0.1) =>
    request<{
      verified: boolean;
      expected_total_g: number;
      actual_weight_g: number;
      tolerance_percent: number;
      lower_bound_g: number;
      upper_bound_g: number;
      items: any[];
    }>('/weight_sensor/verify_cart', {
      method: 'POST',
      body: JSON.stringify({ tolerance }),
    }),

  calibrate: (weight = 500) =>
    request<{ status: string; message: string }>('/weight_sensor/calibrate', {
      method: 'POST',
      body: JSON.stringify({ weight }),
    }),

  tare: () =>
    request<{ status: string; message: string }>('/weight_sensor/tare', {
      method: 'POST',
    }),

  disconnect: () =>
    request<{ status: string; message: string }>('/weight_sensor/disconnect', {
      method: 'POST',
    }),
};

// ─────────────────────────────────────────────────────────────────────────────
// DETECTION API
// ─────────────────────────────────────────────────────────────────────────────
export const detectApi = {
  // Upload an image for detection
  detectImage: async (imageUri: string): Promise<{ detections: Detection[] }> => {
    const formData = new FormData();
    const filename = imageUri.split('/').pop() || 'image.jpg';
    formData.append('image', {
      uri: imageUri,
      name: filename,
      type: 'image/jpeg',
    } as any);

    const res = await fetch(`${BASE_URL}/detect`, {
      method: 'POST',
      body: formData,
      headers: {
        'Bypass-Tunnel-Reminder': 'true',
        'ngrok-skip-browser-warning': 'true',
      },
    });
    return res.json();
  },

  // Trigger camera-side detection on the server
  detectFromCamera: () =>
    request<{ detections: Detection[] }>('/camera/detect', { method: 'POST' }),
};

// ─────────────────────────────────────────────────────────────────────────────
// PAYMENT API
// ─────────────────────────────────────────────────────────────────────────────
export const paymentApi = {
  getConfig: () => request<any>('/payment/config'),

  createIntent: (amount: number, orderId: string, currency = 'pkr') =>
    request<{ clientSecret: string; orderId: string }>(
      '/payment/create-payment-intent',
      {
        method: 'POST',
        body: JSON.stringify({ amount, currency, orderId }),
      }
    ),

  verify: (orderId: string, amount: number, paymentIntentId?: string) =>
    request<{ success: boolean; message: string; transactionId?: string }>(
      '/payment/verify',
      {
        method: 'POST',
        body: JSON.stringify({ orderId, amount, paymentIntentId }),
      }
    ),

  getStatus: (orderId: string) =>
    request<any>(`/payment/status/${orderId}`),
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN AUTH API
// ─────────────────────────────────────────────────────────────────────────────
export const adminAuthApi = {
  signup: (email: string, username: string, password: string) =>
    request<{ token: string; admin: AdminInfo; message: string }>(
      '/admin/signup',
      {
        method: 'POST',
        body: JSON.stringify({ email, username, password }),
      }
    ),

  login: (email: string, password: string) =>
    request<{ token: string; admin: AdminInfo; message: string }>(
      '/admin/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    ),

  logout: (token: string) =>
    requestWithToken<{ message: string }>('/admin/logout', token, {
      method: 'POST',
    }),

  verify: (token: string) =>
    requestWithToken<{ valid: boolean; admin: AdminInfo }>(
      '/admin/verify',
      token
    ),
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN DASHBOARD API
// ─────────────────────────────────────────────────────────────────────────────
export const adminApi = {
  getMetrics: (token: string) =>
    requestWithToken<Metrics>('/admin/metrics', token),

  getProducts: (token: string) =>
    requestWithToken<{ products: Product[] }>('/admin/products', token),

  addProduct: (token: string, data: Partial<Product>) =>
    requestWithToken<{ message: string; product: Product }>(
      '/admin/products',
      token,
      { method: 'POST', body: JSON.stringify(data) }
    ),

  updateProduct: (token: string, id: number, data: Partial<Product>) =>
    requestWithToken<{ message: string; product: Product }>(
      `/admin/products/${id}`,
      token,
      { method: 'PUT', body: JSON.stringify(data) }
    ),

  deleteProduct: (token: string, id: number) =>
    requestWithToken<{ message: string }>(`/admin/products/${id}`, token, {
      method: 'DELETE',
    }),

  getTransactions: (token: string, search?: string, sort_by?: string) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (sort_by) params.set('sort_by', sort_by);
    const qs = params.toString();
    return requestWithToken<{ transactions: Transaction[] }>(
      `/admin/transactions${qs ? `?${qs}` : ''}`,
      token
    );
  },
};
