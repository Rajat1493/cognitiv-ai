// import apiClient from '@/lib/api/axios';
// import { env } from '@/lib/env';

export interface ValidatePasswordElectronicSignatureRequest {
  username: string;
  password: string;
}

export interface ValidatePasswordElectronicSignatureResponse {
  success: boolean;
}

export function validatePasswordElectronicSignature(
  request: ValidatePasswordElectronicSignatureRequest,
): Promise<ValidatePasswordElectronicSignatureResponse> {
  //   return apiClient
  //     .post<ValidatePasswordElectronicSignatureResponse>("todo", request, {
  //       baseURL: env.TODO,
  //     })
  //     .then((res) => res.data);

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: request.username !== 'fail' });
    }, 1000);
  });
}
