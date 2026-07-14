import axios, { type AxiosInstance } from 'axios';

import { env } from '@/lib/env';
import { attachBearerToken } from '@/lib/api/attachBearerToken';

/**
 * Creates and configures a new Axios instance for an internal service.
 * Applies shared defaults (Content-Type, bearer token interceptor, and a
 * pass-through response interceptor) so individual service clients stay DRY.
 */
export function createApiInstance(baseURL: string): AxiosInstance {
  const instance = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  attachBearerToken(instance);

  instance.interceptors.response.use(
    (response) => response,
    (error) => Promise.reject(error),
  );

  return instance;
}

const apiClient = createApiInstance(env.NEXT_PUBLIC_APP_URL);

export default apiClient;
