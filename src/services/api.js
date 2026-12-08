import {Platform} from 'react-native';

// Set EXPO_PUBLIC_API_URL to the Mac's LAN address for a physical device, for
// example: http://192.168.1.25:8000/api/v1. The Android emulator uses the
// special 10.0.2.2 host to reach the development machine.
const DEFAULT_HOST = Platform.select({
  android: 'http://10.0.2.2:8000',
  default: 'http://127.0.0.1:8000',
});

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

export const API_BASE_URL = configuredApiUrl || `${DEFAULT_HOST}/api/v1`;
const API_REQUEST_TIMEOUT_MS = 15000;

async function fetchApi(url, options) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {...options, signal: controller.signal});
  } catch (cause) {
    if (cause?.name === 'AbortError') {
      const error = new Error(
        'The request timed out. Check that the backend is running and that your phone is connected to the same Wi-Fi network as the computer.'
      );
      error.code = 'NETWORK_TIMEOUT';
      error.cause = cause;
      throw error;
    }
    const error = new Error(
      `Unable to reach the SkinAI server at ${API_BASE_URL}. ` +
        'Make sure the backend is running and the device is on the same network.'
    );
    error.code = 'NETWORK_ERROR';
    error.cause = cause;
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function requestJson(path, {method = 'GET', body, token} = {}) {
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  response = await fetchApi(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const firstFieldError =
      typeof payload === 'object' && payload !== null
        ? Object.values(payload).flat()[0]
        : null;
    const message =
      payload?.detail ||
      (typeof firstFieldError === 'string' ? firstFieldError : null) ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

async function appendImageField(formData, fieldName, image) {
  if (!image) return;
  if (Platform.OS === 'web') {
    if (image.file) {
      formData.append(fieldName, image.file, image.name || `${fieldName}.jpg`);
      return;
    }
    if (image.uri) {
      const resp = await fetch(image.uri);
      const blob = await resp.blob();
      const filename = image.name || `${fieldName}.jpg`;
      formData.append(fieldName, blob, filename);
      return;
    }
  }

  if (image.uri) {
    const filename = image.name || image.uri.split('/').pop() || `${fieldName}.jpg`;
    const ext = filename.split('.').pop()?.toLowerCase();
    const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';
    formData.append(fieldName, {
      uri: image.uri,
      name: filename,
      type: mimeType,
    });
  }
}

async function buildScanFormData(imagesMap, extraFields = {}) {
  const formData = new FormData();
  for (const [fieldName, img] of Object.entries(imagesMap)) {
    await appendImageField(formData, fieldName, img);
  }
  Object.entries(extraFields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      formData.append(key, String(value));
    }
  });
  return formData;
}

// Auth & Onboarding Profile
export function signupWithEmailPassword({email, password, fullName = '', onboarding}) {
  return requestJson('/auth/signup/', {
    method: 'POST',
    body: {
      email,
      password,
      full_name: fullName,
      onboarding,
    },
  });
}

export function loginWithEmailPassword({email, password}) {
  return requestJson('/auth/login/', {
    method: 'POST',
    body: {
      email,
      password,
    },
  });
}

export function requestPhoneOtp({countryCode = '+91', phoneNumber}) {
  return requestJson('/auth/otp/request/', {
    method: 'POST',
    body: {
      channel: 'phone',
      country_code: countryCode,
      phone_number: phoneNumber,
    },
  });
}

export function verifyPhoneOtp({countryCode = '+91', phoneNumber, otp, onboarding}) {
  return requestJson('/auth/otp/verify/', {
    method: 'POST',
    body: {
      channel: 'phone',
      country_code: countryCode,
      phone_number: phoneNumber,
      otp,
      onboarding,
    },
  });
}

export function continueWithEmail({email, onboarding}) {
  return requestJson('/auth/email/', {
    method: 'POST',
    body: {email, onboarding},
  });
}

export function socialAuth({provider, idToken = '', email = '', fullName = '', onboarding}) {
  return requestJson('/auth/social/', {
    method: 'POST',
    body: {
      provider,
      id_token: idToken,
      email,
      full_name: fullName,
      onboarding,
    },
  });
}

export function getMe(token) {
  return requestJson('/auth/me/', {token});
}

export function fetchAccountProfile(token) {
  return requestJson('/auth/profile/', {token});
}

export function updateAccountProfile(token, {fullName, skinProfile} = {}) {
  return requestJson('/auth/profile/', {
    method: 'PATCH',
    token,
    body: {
      ...(fullName !== undefined ? {full_name: fullName} : {}),
      ...(skinProfile ? {skin_profile: skinProfile} : {}),
    },
  });
}

export function refreshAuthToken(refresh) {
  return requestJson('/auth/token/refresh/', {
    method: 'POST',
    body: {refresh},
  });
}

export function getSkinProfile(token) {
  return requestJson('/profile/skin/', {token});
}

export function updateSkinProfile(token, profileData) {
  return requestJson('/profile/skin/', {
    method: 'PATCH',
    token,
    body: profileData,
  });
}

// Image Validation & Dual-Photo Product Scanning
export async function validateImageQuality(image, token) {
  if (!token) {
    const error = new Error('Please log in before uploading photos.');
    error.status = 401;
    throw error;
  }
  const formData = await buildScanFormData({image});
  const response = await fetchApi(`${API_BASE_URL}/validate-image/`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.detail || `Image validation failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

export async function scanProductRequest({
  image = null,
  ingredientsImage = null,
  barcodeImage = null,
  imageSide = 'back',
  skinType = '',
  routine = '',
  sunExposure = '',
  age = null,
  barcode = '',
  ingredientText = '',
  brand = '',
  productName = '',
  token = null,
} = {}) {
  if (!token) {
    const error = new Error('Please log in to scan and upload product photos.');
    error.status = 401;
    throw error;
  }
  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const hasPhotos = Boolean(ingredientsImage || barcodeImage || image);
  let body;
  if (hasPhotos) {
    body = await buildScanFormData(
      {
        ...(ingredientsImage ? {ingredients_image: ingredientsImage} : {}),
        ...(barcodeImage ? {barcode_image: barcodeImage} : {}),
        ...(image && !ingredientsImage ? {image} : {}),
      },
      {
        image_side: imageSide,
        skin_type: skinType,
        routine,
        sun_exposure: sunExposure,
        age,
        barcode,
        ingredient_text: ingredientText,
        brand,
        product_name: productName,
      }
    );
  } else {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify({
      image_side: imageSide,
      skin_type: skinType,
      routine,
      sun_exposure: sunExposure,
      ...(age ? {age} : {}),
      barcode,
      ingredient_text: ingredientText,
      brand,
      product_name: productName,
    });
  }

  const response = await fetchApi(`${API_BASE_URL}/scan-product/`, {
    method: 'POST',
    headers,
    body,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.detail || `Scan failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

export function verifyIngredientsRequest({
  scanId,
  ingredientList,
  brand,
  productName,
  category,
  skinType,
  routine,
  sunExposure,
  age,
  token,
}) {
  if (!token) {
    const error = new Error('Please log in to verify and analyze ingredients.');
    error.status = 401;
    throw error;
  }
  return requestJson('/verify-ingredients/', {
    method: 'POST',
    token,
    body: {
      scan_id: scanId,
      ingredient_list: ingredientList,
      brand,
      product_name: productName,
      category,
      skin_type: skinType,
      routine,
      sun_exposure: sunExposure,
      ...(age ? {age} : {}),
    },
  });
}

// Catalog, Comparison, Saved Products & Reports
export function fetchProducts(query = '', {category = '', barcode = ''} = {}) {
  const params = new URLSearchParams();
  if (query) params.append('q', query);
  if (category) params.append('category', category);
  if (barcode) params.append('barcode', barcode);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return requestJson(`/products/${qs}`);
}

export function fetchProductDetail(productId) {
  return requestJson(`/products/${productId}/`);
}

export function fetchProductAnalysis(productId, skinType = '') {
  const qs = skinType ? `?skin_type=${encodeURIComponent(skinType)}` : '';
  return requestJson(`/products/${productId}/analysis/${qs}`);
}

export function fetchIngredientDetail(ingredientId) {
  return requestJson(`/ingredients/${ingredientId}/`);
}

export function compareProductsRequest(productIds, skinType = '') {
  return requestJson('/compare-products/', {
    method: 'POST',
    body: {product_ids: productIds, skin_type: skinType},
  });
}

export function saveProductRequest(token, productId, notes = '') {
  return requestJson('/save-product/', {
    method: 'POST',
    token,
    body: {product_id: productId, notes},
  });
}

export function fetchSavedProducts(token) {
  return requestJson('/saved-products/', {token});
}

export function removeSavedProductRequest(token, productId) {
  return requestJson(`/saved-products/${productId}/`, {
    method: 'DELETE',
    token,
  });
}

export function fetchAlternatives(productId, skinType = '') {
  const qs = skinType ? `?skin_type=${encodeURIComponent(skinType)}` : '';
  return requestJson(`/alternatives/${productId}/${qs}`);
}

export function reportProductIssue(
  productId,
  {issueType, description, suggestedIngredientList = ''},
  token = null
) {
  return requestJson(`/products/${productId}/report-issue/`, {
    method: 'POST',
    token,
    body: {
      issue_type: issueType,
      description,
      suggested_ingredient_list: suggestedIngredientList,
    },
  });
}

function toApiPath(url) {
  if (!url) return null;
  if (url.startsWith(API_BASE_URL)) return url.slice(API_BASE_URL.length) || '/';
  if (url.startsWith('/api/v1/')) return url.slice('/api/v1'.length);
  try {
    const parsed = new URL(url);
    return `${parsed.pathname.replace('/api/v1', '')}${parsed.search}`;
  } catch {
    return url;
  }
}

export async function fetchScanHistory(token, {all = false} = {}) {
  if (!all) return requestJson('/scans/', {token});

  const records = [];
  let nextPath = '/scans/';
  let count = 0;
  while (nextPath) {
    const page = await requestJson(nextPath, {token});
    const pageRecords = Array.isArray(page) ? page : page?.results || [];
    records.push(...pageRecords);
    count = page?.count ?? records.length;
    nextPath = Array.isArray(page) ? null : toApiPath(page?.next);
  }
  return {count, results: records};
}

export function deleteScanHistoryItem(token, scanId) {
  return requestJson(`/scans/${scanId}/`, {
    method: 'DELETE',
    token,
  });
}
