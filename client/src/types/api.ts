const BASE_URL = "https://pixeldraw.cituljko.pp.ua/api";

export type ErrorCode =
| "DUPLICATE_USERNAME"
| "BAD_PICTURE_DATA"
| "LOGGED_IN"
| "INCORRECT_CREDENTIALS"
| "INVALID_DATA"
| "NO_SUCH_ENTITY"
| "NOT_YOURS"
| "NOT_AUTHENTICATED"
| "INTERNAL_ERROR";

type APIErrorCommon = {
    failed: true;
    code: ErrorCode;
};

export type LoginRes = {
    failed: false;
    token: string;
    user_id: string;
    username: string;
}

export type UserCreationRes = {
    failed: false;
    user_id: string;
}

type BasePictureDto = {
    name: string;
    picture_data: string[][];
}

export type PictureDto = BasePictureDto & {
    picture_id: string;
    author: {
    user_id: string;
    username: string;
    };
    created_at: string;
    updated_at: string;
};

export type NewPictureRes = {
    failed: false;
    picture_id: string;
}

export interface PictureListingPage {
    pictures: PictureDto[];
    total: number;
}

export type GetPictureRes = {
    failed: false;
    picture: PictureDto;
}


export class ApiClientError extends Error {
  code: ErrorCode;
  extra?: unknown;

  constructor(code: ErrorCode, message: string, extra?: unknown) {
    super(message);
    this.code = code;
    this.extra = extra;
  }
}

export function getErrorMessage(err: unknown, fallback = 'Došlo je do greške.'): string {
  if (err instanceof ApiClientError) {
    const map: Record<ErrorCode, string> = {
      DUPLICATE_USERNAME: 'Korisničko ime je već zauzeto.',
      BAD_PICTURE_DATA: 'Podaci crteža nisu ispravni (matrica mora biti između 1x1 i 24x24 sa #rgb/#rrggbb bojama).',
      LOGGED_IN: 'Već ste prijavljeni.',
      INCORRECT_CREDENTIALS: 'Pogrešno korisničko ime ili lozinka.',
      INVALID_DATA: 'Uneseni podaci nisu validni.',
      NO_SUCH_ENTITY: 'Traženi crtež ne postoji.',
      NOT_YOURS: 'Nemate dozvolu da menjate ili brišete tuđi crtež.',
      NOT_AUTHENTICATED: 'Morate biti prijavljeni za ovu akciju.',
      INTERNAL_ERROR: 'Interna greška servera (kontaktirajte asistenta: iciganovic@raf.rs).'
    };
    return map[err.code] ?? fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined)
  };

  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => null);

  if (!res.ok || (data && data.failed === true)) {
    const code: ErrorCode = data?.code ?? 'INTERNAL_ERROR';
    throw new Error(`API request failed with code: ${code}`)
  }

  return data as T;
}

export const authApi = {
  login: (username: string, password: string) =>
    apiRequest<LoginRes>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    }),
  register: (username: string, password: string) =>
    apiRequest<UserCreationRes>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    })
};

export const picturesApi = {
  list: (params: { page?: number; limit?: number; author?: string; older_first?: boolean }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.author) qs.set('author', params.author);
    if (params.older_first !== undefined) qs.set('older_first', String(params.older_first));
    const query = qs.toString();
    return apiRequest<PictureListingPage>(`/pictures/${query ? `?${query}` : ''}`);
  },
  getById: (pictureId: string) =>
    apiRequest<GetPictureRes>(`/pictures/${encodeURIComponent(pictureId)}`),
  create: (payload: BasePictureDto, token: string) =>
    apiRequest<NewPictureRes>(
      '/pictures/',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  update: (pictureId: string, payload: Partial<BasePictureDto>, token: string) =>
    apiRequest<{ failed: false }>(
      `/pictures/${encodeURIComponent(pictureId)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),
  remove: (pictureId: string, token: string) =>
    apiRequest<{ failed: false }>(
      `/pictures/${encodeURIComponent(pictureId)}`,
      { method: 'DELETE' },
      token
    )
};