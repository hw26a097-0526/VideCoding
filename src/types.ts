/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// プレイヤーのスキルパラメーター
export interface Skills {
  tech: number;
  finance: number;
  science: number; // サイエンス & ライフ（健康、サイエンス、論理）
  business: number; // ビジネス & キャリア
}

// 職業/ジョブレベル
export type JobLevel = 'intern' | 'junior' | 'senior' | 'master';

// 職業の詳細データ
export interface JobInfo {
  id: JobLevel;
  name: string;
  jpName: string;
  minXp: number;
  skillsRequired: number; // 転職に必要な合計スキル値
  icon: string;
  color: string;
}

// プレイヤーの全体ステータス
export interface PlayerState {
  name: string;
  job: JobLevel;
  skills: Skills;
  xp: number;
  gold: number;
  position: number; // ボード上のマス位置 (0 から 23)
  inventory: string[]; // 所持アイテムID
  streak: number; // 連続正解数
}

// マスの種類
export type SpaceType =
  | 'start'
  | 'tech'
  | 'finance'
  | 'science'
  | 'business'
  | 'shop'
  | 'event'
  | 'promotion' // 転職マス
  | 'rest'; // 休息・回復マス

// マスのデータ
export interface BoardSpace {
  id: number;
  name: string;
  type: SpaceType;
  description: string;
  color: string;
}

// AIが生成するクイズデータ
export interface QuizQuestion {
  category: SpaceType;
  topic: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

// AIが生成するイベントデータ
export interface EventData {
  title: string;
  story: string;
  effectText: string;
  effects: {
    tech: number;
    finance: number;
    science: number;
    business: number;
    xp: number;
    gold: number;
  };
}

// ショップで買えるアイテム
export interface Item {
  id: string;
  name: string;
  description: string;
  cost: number;
  effectType: 'dice_fixed' | 'double_dice' | 'double_gain' | 'delete_wrong_option';
  icon: string;
}
