import axiosInstance from "./axiosClient";

// API 경로 상수
const PATHS = {
  userSignIn: "/user-api/auth/sign-in",
  userSignUp: "/user-api/auth/sign-up",
  userRefresh: "/user-api/auth/refresh",
  staffSignIn: "/staff-api/auth/sign-in",
  staffSignUp: "/staff-api/auth/sign-up",
  staffRefresh: "/staff-api/auth/refresh",
};

// 로그인 요청 DTO
export type SignInDto = {
  account: string;
  password: string;
};

// 회원가입 요청 DTO
export type SignUpDto = {
  account: string;
  password: string;
  name: string;
  nickname: string;
  phoneNumber: string;
};

// JWT 토큰 응답
export type JwtToken = {
  grantType: string;
  accessToken: string;
  refreshToken: string;
};

// 회원가입 응답 DTO
export type UserDto = {
  account: string;
  name: string;
  nickname: string;
  phoneNumber: string;
};

// 사용자 VO (UserVo)
export type UserVo = {
  id: number;
  account: string;
  name: string;
  nickname: string;
  phoneNumber: string;
  createdAt: string; // date-time
  updatedAt: string; // date-time
};

// 리프레시 토큰 요청 DTO
export type RefreshTokenRequest = {
  refreshToken: string;
};

// Staff 관련 타입 (기존 유지)
export type StaffSignInPayload = { account: string; password: string };

export type StaffSignUpPayload = {
  account: string;
  pw: string;
  name: string;
  phoneNumber: string;
  centerId?: string | null;
};

export const authApi = {
  // 사용자 로그인
  signInUser: (payload: SignInDto) =>
    axiosInstance.post<JwtToken>(PATHS.userSignIn, payload),

  // 사용자 회원가입
  signUpUser: (payload: SignUpDto) =>
    axiosInstance.post<UserDto>(PATHS.userSignUp, payload),

  // 사용자 토큰 갱신
  refreshUserToken: (payload: RefreshTokenRequest) =>
    axiosInstance.post<JwtToken>(PATHS.userRefresh, payload),

  // Staff 로그인 (기존 유지)
  signInStaff: (payload: StaffSignInPayload) =>
    axiosInstance.post(PATHS.staffSignIn, payload),

  // Staff 회원가입 (기존 유지)
  signUpStaff: (payload: StaffSignUpPayload) =>
    axiosInstance.post(PATHS.staffSignUp, payload),

  // Staff 토큰 갱신
  refreshStaffToken: (payload: RefreshTokenRequest) =>
    axiosInstance.post<JwtToken>(PATHS.staffRefresh, payload),
};
