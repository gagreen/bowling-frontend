import axiosInstance from "./axiosClient";
import { ApiResponse } from "./centers";

// API 경로 상수
const PATHS = {
  startGame: "/user-api/games/start",
  addRoll: (gameId: number) => `/user-api/games/${gameId}/rolls`,
  finishGame: (gameId: number) => `/user-api/games/${gameId}/finish`,
  recordGame: "/user-api/games",
  getGames: "/user-api/games",
  getGameDetail: (gameId: number) => `/user-api/games/${gameId}`,
};

// 게임 시작 요청 DTO
export type GameStartDto = {
  centerId: number;
};

// 롤 추가 요청 DTO
export type RollAddDto = {
  frameNumber: number;
  rollNumber: number;
  pins: number;
};

// 롤 응답 DTO
export type RollResponseDto = {
  id: number;
  frameId: number;
  frameNumber: number;
  rollNumber: number;
  pins: number;
};

// 프레임 기록 DTO
export type FrameRecordDto = {
  frameNumber: number;
  rolls: RollRecordDto[];
};

// 롤 기록 DTO
export type RollRecordDto = {
  rollNumber: number;
  pins: number;
};

// 게임 기록 요청 DTO (완료된 게임)
export type GameRecordDto = {
  centerId: number;
  frames: FrameRecordDto[];
};

// 게임 검색 요청 DTO
export type GameSearchDto = {
  startDate?: string; // date format: YYYY-MM-DD
  endDate?: string; // date format: YYYY-MM-DD
};

// 사용자 VO
export type UserVo = {
  id: number;
  account: string;
  name: string;
  nickname: string;
  phoneNumber: string;
  createdAt: string;
  updatedAt: string;
};

// 볼링장 VO
export type BowlingCenterVo = {
  id: number;
  name: string;
  state: string;
  city: string;
  district: string;
  detailAddress: string;
  telNumber?: string;
  laneCount?: number;
  createdAt: string;
  updatedAt: string;
  isMyFavorite?: boolean;
  myNote?: string | null;
};

// 게임 VO (목록 조회용)
export type GameVo = {
  id: number;
  user: UserVo;
  center: BowlingCenterVo;
  createdAt: string;
  updatedAt: string;
  totalScore?: number;
  strikeCount?: number;
  spareCount?: number;
  gutterCount?: number;
};

// 롤 상세 DTO
export type RollDetailDto = {
  id: number;
  rollNumber: number;
  pins: number;
};

// 프레임 상세 DTO
export type FrameDetailDto = {
  id: number;
  frameNumber: number;
  rolls: RollDetailDto[];
};

// 게임 상세 DTO
export type GameDetailDto = {
  id: number;
  userId: number;
  centerId: number;
  createdAt: string;
  updatedAt: string;
  totalScore: number;
  strikeCount: number;
  spareCount: number;
  gutterCount: number;
  frames: FrameDetailDto[];
};

// 게임 목록 응답 타입
export type GameListResponse = GameVo[];

export const gameApi = {
  // 게임 시작
  startGame: (data: GameStartDto) =>
    axiosInstance.post<GameVo>(PATHS.startGame, data),

  // 롤 기록
  addRoll: (gameId: number, data: RollAddDto) =>
    axiosInstance.post<RollResponseDto>(PATHS.addRoll(gameId), data),

  // 게임 종료
  finishGame: (gameId: number) =>
    axiosInstance.put<GameDetailDto>(PATHS.finishGame(gameId)),

  // 게임 기록 (완료된 게임 한 번에 기록)
  recordGame: (data: GameRecordDto) =>
    axiosInstance.post<GameDetailDto>(PATHS.recordGame, data),

  // 게임 기록 조회
  getGames: (params?: GameSearchDto) =>
    axiosInstance.get<GameListResponse>(PATHS.getGames, {
      params,
    }),

  // 게임 상세 조회
  getGameDetail: (gameId: number) =>
    axiosInstance.get<GameDetailDto>(PATHS.getGameDetail(gameId)),
};
