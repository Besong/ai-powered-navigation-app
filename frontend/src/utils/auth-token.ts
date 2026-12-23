const TOKEN_KEY = "navigation_access_token";

export function getAccessToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function removeAccessToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}