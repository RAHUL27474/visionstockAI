const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
export function getStoredAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
}
export function getStoredRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
}
export function saveStoredTokens(tokens) {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
}
export function clearStoredTokens() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
}
