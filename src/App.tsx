/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Award,
  BookOpen,
  TrendingUp,
  Code,
  Atom,
  Briefcase,
  ShoppingBag,
  Coffee,
  HelpCircle,
  Volume2,
  VolumeX,
  Flame,
  Coins,
  User,
  CheckCircle,
  XCircle,
  Compass,
  FileText,
  ChevronRight,
  RotateCcw,
  BadgeAlert,
  GraduationCap,
  Eye,
  EyeOff
} from "lucide-react";

import { Skills, JobLevel, JobInfo, PlayerState, QuizQuestion, EventData, Item, BoardSpace } from "./types";
import { BOARD_SPACES } from "./components/Board";
import Board from "./components/Board";
import Dice from "./components/Dice";
import { audio } from "./components/AudioEngine";

// ジョブランクの定義
const JOBS: Record<JobLevel, JobInfo> = {
  intern: {
    id: "intern",
    name: "Intern",
    jpName: "見習いインターン",
    minXp: 0,
    skillsRequired: 0,
    icon: "🌱",
    color: "from-slate-500 to-slate-400"
  },
  junior: {
    id: "junior",
    name: "Junior",
    jpName: "自立したジュニア",
    minXp: 150,
    skillsRequired: 4, // 合計スキル値
    icon: "🚀",
    color: "from-blue-500 to-indigo-500"
  },
  senior: {
    id: "senior",
    name: "Senior",
    jpName: "頼れるシニアプロ",
    minXp: 400,
    skillsRequired: 12,
    icon: "👑",
    color: "from-violet-500 to-fuchsia-500"
  },
  master: {
    id: "master",
    name: "Master",
    jpName: "賢者グランドマスター",
    minXp: 800,
    skillsRequired: 24,
    icon: "🌌",
    color: "from-amber-500 to-rose-500"
  }
};

// アイテムの定義
const SHOP_ITEMS: Item[] = [
  {
    id: "focus_drink",
    name: "集中ブーストドリンク",
    description: "脳を活性化させ、次回のダイスの目を「3」に固定する。狙ったマスへ進むのに最適。",
    cost: 80,
    effectType: "dice_fixed",
    icon: "🧪"
  },
  {
    id: "cheat_sheet",
    name: "AIお助けカンペ",
    description: "クイズで間違っている選択肢を2つ消去し、50%の確率で正解できるようにする。",
    cost: 100,
    effectType: "delete_wrong_option",
    icon: "📜"
  },
  {
    id: "double_shoes",
    name: "韋駄天スニーカー",
    description: "次回のダイスで出た目の数だけ、さらに追加で移動できる（実質移動距離2倍）。",
    cost: 120,
    effectType: "double_dice",
    icon: "👟"
  },
  {
    id: "knowledge_scroll",
    name: "知識倍増の魔導書",
    description: "次回のイベントまたはクイズで獲得できる「XP」「ゴールド」「スキル」がすべて2倍になる。",
    cost: 150,
    effectType: "double_gain",
    icon: "📖"
  }
];

export default function App() {
  // ゲームの進行段階
  // 'start' | 'playing' | 'game_over'
  const [gameState, setGameState] = useState<'start' | 'playing' | 'game_over'>('start');

  // サウンドのトグル
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // プレイヤー状態
  const [player, setPlayer] = useState<PlayerState>({
    name: "",
    job: "intern",
    skills: { tech: 0, finance: 0, science: 0, business: 0 },
    xp: 0,
    gold: 150,
    position: 0,
    inventory: [],
    streak: 0
  });

  // アクティブなバフ効果 (1回使うと消える)
  const [activeBuff, setActiveBuff] = useState<Item['effectType'] | null>(null);
  const [buffItemName, setBuffItemName] = useState<string | null>(null);

  // ダイスロール結果の受け取り
  const [diceResult, setDiceResult] = useState<number | null>(null);
  const [isMoving, setIsMoving] = useState<boolean>(false);

  // AIアクションモーダル状態
  const [modalType, setModalType] = useState<'quiz' | 'event' | 'shop' | 'promotion' | 'rest' | 'start_pass' | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // 現在表示中のデータ
  const [currentQuiz, setCurrentQuiz] = useState<QuizQuestion | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [currentEvent, setCurrentEvent] = useState<EventData | null>(null);
  const [currentPromotion, setCurrentPromotion] = useState<QuizQuestion | null>(null);

  // ゲームログ
  const [logs, setLogs] = useState<string[]>([
    "SkillUp Questにログインしました。学びの旅を始めましょう！"
  ]);
  const [isLogOpen, setIsLogOpen] = useState<boolean>(true);
  const [isSkillsOpen, setIsSkillsOpen] = useState<boolean>(false);
  const [isItemsOpen, setIsItemsOpen] = useState<boolean>(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);
  const [isModalHidden, setIsModalHidden] = useState<boolean>(false);
  const [selectedJob, setSelectedJob] = useState<JobLevel>('intern');

  // モーダル状態の変化を監視し、非表示状態を連動リセット
  useEffect(() => {
    if (modalType === null) {
      setIsModalHidden(false);
    }
  }, [modalType]);

  // グランドマスタークリア時のAI総評（キャリアレポート）
  const [finalReport, setFinalReport] = useState<string>("");
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);

  // 音声のトグル変更監視
  useEffect(() => {
    audio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // ログを追加するヘルパー
  const addLog = (message: string) => {
    const time = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs((prev) => [`[${time}] ${message}`, ...prev]);
  };

  // ゲーム開始
  const handleStartGame = (name: string, job: JobLevel = "intern") => {
    if (!name.trim()) return;
    audio.playClick();

    // 難易度（ジョブ）に応じた初期ステータス
    let initialSkills = { tech: 0, finance: 0, science: 0, business: 0 };
    let initialXp = 0;
    let initialGold = 150;

    if (job === "junior") {
      initialSkills = { tech: 1, finance: 1, science: 1, business: 1 };
      initialXp = 150;
      initialGold = 200;
    } else if (job === "senior") {
      initialSkills = { tech: 3, finance: 3, science: 3, business: 3 };
      initialXp = 400;
      initialGold = 300;
    } else if (job === "master") {
      initialSkills = { tech: 6, finance: 6, science: 6, business: 6 };
      initialXp = 800;
      initialGold = 500;
    }

    setPlayer({
      name: name.trim(),
      job: job,
      skills: initialSkills,
      xp: initialXp,
      gold: initialGold,
      position: 0,
      inventory: [],
      streak: 0
    });
    setLogs([`SkillUp Questへようこそ！難易度「${JOBS[job].jpName}」で知的冒険が今始まります。`]);
    setGameState('playing');
  };

  // 1マスの移動終了後、そのマスのイベントを実行
  const handleSpaceAction = async (position: number) => {
    const space = BOARD_SPACES[position];
    addLog(`「${space.name}」（${space.description}）に到着。`);

    if (space.type === "shop") {
      setModalType("shop");
      return;
    }

    if (space.type === "rest") {
      setModalType("rest");
      return;
    }

    if (space.type === "start") {
      setModalType("start_pass");
      return;
    }

    if (space.type === "promotion") {
      handlePromotionCheck(space);
      return;
    }

    if (["tech", "finance", "science", "business"].includes(space.type)) {
      await fetchQuizFromAI(space.type);
      return;
    }

    if (space.type === "event") {
      await fetchEventFromAI();
      return;
    }
  };

  // ダイスロールが完了したとき
  const handleRollComplete = async (rollValue: number) => {
    setIsMoving(true);
    setDiceResult(rollValue);

    let finalSteps = rollValue;
    if (activeBuff === "double_dice") {
      finalSteps = rollValue * 2;
      addLog(`✨韋駄天スニーカーの効果発動！ 移動距離が2倍（${rollValue} → ${finalSteps}）になりました！`);
      setActiveBuff(null);
      setBuffItemName(null);
    } else if (activeBuff === "dice_fixed") {
      setActiveBuff(null);
      setBuffItemName(null);
    }

    let currentPos = player.position;
    for (let i = 1; i <= finalSteps; i++) {
      await new Promise((resolve) => {
        setTimeout(() => {
          currentPos = (currentPos + 1) % 24;
          setPlayer((prev) => {
            const nextState = { ...prev, position: currentPos };
            if (currentPos === 0) {
              audio.playCoin();
              nextState.gold += 100;
              nextState.xp += 30;
              setTimeout(() => addLog("🚩スタートマスを通過！ 基本給として 100ゴールド と XP 30 を獲得しました！"), 0);
            }
            return nextState;
          });
          audio.playDiceRoll();
          resolve(null);
        }, 120);
      });
    }

    setIsMoving(false);
    await handleSpaceAction(currentPos);
  };

  // AIクイズを生成・取得
  const fetchQuizFromAI = async (category: string) => {
    setIsLoading(true);
    setApiError(null);
    setModalType("quiz");
    setCurrentQuiz(null);
    setSelectedAnswer(null);
    setIsAnswered(false);

    try {
      const response = await fetch("/api/quest/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          jobName: JOBS[player.job].jpName,
          playerSkills: player.skills
        })
      });
      const data = await response.json();
      if (response.ok) {
        setCurrentQuiz(data);
      } else {
        throw new Error(data.error || "通信エラーが発生しました");
      }
    } catch (err: any) {
      console.error(err);
      setApiError("AIクイズの動的生成に失敗しました。ローカルデータを読み込みます。");
      setCurrentQuiz({
        category: category as any,
        topic: "学びの基礎",
        question: "仕事や学習において、最も効果的な振り返り手法（KPT）の「T」は何を意味しているでしょう？",
        options: ["Task (課題)", "Try (次に試すこと)", "Time (時間制限)", "Target (最終目標)"],
        answerIndex: 1,
        explanation: "KPTは Keep (良かったこと・続けること)、Problem (課題・悪かったこと)、Try (次に挑戦すること・改善策) の頭文字です。Tryを設定することで、次回の行動を具体化して着実に成長できます。"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // AIイベントを生成・取得
  const fetchEventFromAI = async () => {
    setIsLoading(true);
    setApiError(null);
    setModalType("event");
    setCurrentEvent(null);

    try {
      const response = await fetch("/api/event/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobName: JOBS[player.job].jpName,
          playerSkills: player.skills
        })
      });
      const data = await response.json();
      if (response.ok) {
        setCurrentEvent(data);
      } else {
        throw new Error(data.error || "通信エラーが発生しました");
      }
    } catch (err: any) {
      console.error(err);
      setApiError("AIイベントの動的生成に失敗しました。");
      setCurrentEvent({
        title: "読書の秋",
        story: "話題のビジネス新書と資産運用の本をじっくり読み、新たなインスピレーションを得ました。",
        effectText: "すべてのスキルが1上昇し、XPを30獲得した！",
        effects: { tech: 1, finance: 1, science: 1, business: 1, xp: 30, gold: -10 }
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 昇格マスのチェック
  const handlePromotionCheck = async (space: BoardSpace) => {
    const currentJobInfo = JOBS[player.job];
    let targetJobKey: JobLevel = "junior";
    
    if (player.job === "intern") targetJobKey = "junior";
    else if (player.job === "junior") targetJobKey = "senior";
    else if (player.job === "senior") targetJobKey = "master";
    else {
      addLog("すでに最高役職に就いています！ このマスは栄光のモニュメントです。");
      setModalType("rest");
      return;
    }

    const targetJobInfo = JOBS[targetJobKey];
    const totalSkills = player.skills.tech + player.skills.finance + player.skills.science + player.skills.business;

    if (totalSkills < targetJobInfo.skillsRequired) {
      setModalType("rest");
      addLog(`⚠️ 昇格のチャンスでしたが、まだ技術・知識（合計スキル）が足りません。必要: ${targetJobInfo.skillsRequired} (現在: ${totalSkills})`);
      alert(`昇格試練に挑戦するには、合計スキル値が【${targetJobInfo.skillsRequired}】以上必要です（現在: ${totalSkills}）。他のマスでスキルを磨きましょう！`);
      return;
    }

    setIsLoading(true);
    setApiError(null);
    setModalType("promotion");
    setCurrentPromotion(null);
    setSelectedAnswer(null);
    setIsAnswered(false);

    try {
      const response = await fetch("/api/promotion/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentJob: currentJobInfo.jpName,
          targetJob: targetJobInfo.jpName,
          playerSkills: player.skills
        })
      });
      const data = await response.json();
      if (response.ok) {
        setCurrentPromotion(data);
      } else {
        throw new Error(data.error || "通信エラーが発生しました");
      }
    } catch (err: any) {
      console.error(err);
      setApiError("昇格試練の動的生成に失敗しました。");
      setCurrentPromotion({
        category: "promotion",
        topic: "プロフェッショナリズム",
        question: "極めて重要なプロジェクトの納期直前、予期せぬ致命的な不具合を発見しました。チームを率いるプロとして、最適な行動はどれですか？",
        options: [
          "不具合を隠蔽し、リリース後にサイレント修正する",
          "すぐに開発を止め、原因を分析。納期調整が必要な場合は、現状データと代替案を直ちにステークホルダーへ報告し相談する",
          "バグを発見した担当者を激しく叱責し、ペナルティを与える",
          "パニックを避けるため、自分一人で抱え込んで徹夜で直そうとする"
        ],
        answerIndex: 1,
        explanation: "不具合の隠蔽や感情的対応は、プロフェッショナルとして最悪の結果を招きます。事実を正確に把握し、代替プランとともに迅速に共有することが、信頼を守りプロジェクトを成功に導く唯一の選択です。"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // クイズ回答時の処理
  const handleAnswerQuiz = (index: number, isPromo: boolean = false) => {
    if (isAnswered) return;
    setSelectedAnswer(index);
    setIsAnswered(true);

    const quiz = isPromo ? currentPromotion : currentQuiz;
    if (!quiz) return;

    const correct = index === quiz.answerIndex;
    const multiplier = activeBuff === "double_gain" ? 2 : 1;
    if (activeBuff === "double_gain") {
      setActiveBuff(null);
      setBuffItemName(null);
    }

    if (correct) {
      audio.playCorrect();
      const newStreak = player.streak + 1;
      const streakBonus = Math.floor(newStreak / 3) * 10;
      
      const gainSkill = 1 * multiplier;
      const gainXp = (40 + streakBonus) * multiplier;
      const gainGold = (50 + streakBonus) * multiplier;

      setPlayer((prev) => {
        const nextSkills = { ...prev.skills };
        const cat = quiz.category as keyof Skills;
        if (cat in nextSkills) {
          nextSkills[cat] = (nextSkills[cat] || 0) + gainSkill;
        } else {
          nextSkills.business = (nextSkills.business || 0) + gainSkill;
          nextSkills.tech = (nextSkills.tech || 0) + gainSkill;
        }

        return {
          ...prev,
          skills: nextSkills,
          xp: prev.xp + gainXp,
          gold: prev.gold + gainGold,
          streak: newStreak
        };
      });

      addLog(`🎯 クイズ正解！ ${quiz.topic} についての理解が深まりました。[${quiz.category.toUpperCase()} +${gainSkill}、XP +${gainXp}、ゴールド +${gainGold}]`);
      if (newStreak >= 3) {
        addLog(`🔥 正解ストリーク継続中！ ${newStreak}連続正解で、ボーナスゴールドが加算されました！`);
      }

      if (isPromo) {
        setTimeout(() => handlePromotePlayer(), 1000);
      }
    } else {
      audio.playIncorrect();
      setPlayer((prev) => ({ ...prev, streak: 0 }));
      addLog(`❌ クイズ不正解。解説を読んで学びを得ましょう。[ストリークがリセットされました]`);
    }
  };

  // 昇格の実行
  const handlePromotePlayer = () => {
    let nextJob: JobLevel = "junior";
    if (player.job === "intern") nextJob = "junior";
    else if (player.job === "junior") nextJob = "senior";
    else if (player.job === "senior") nextJob = "master";

    audio.playLevelUp();
    setPlayer((prev) => ({
      ...prev,
      job: nextJob
    }));

    addLog(`🎊 昇格おめでとうございます！ 役職が 【${JOBS[nextJob].jpName}】 にレベルアップしました！`);
    alert(`🎉 素晴らしい！ 昇格試練を突破し、【${JOBS[nextJob].jpName}】に昇進しました！`);

    if (nextJob === "master") {
      setTimeout(() => triggerGameClear(), 2000);
    }
  };

  // ゲームクリアのトリガー（AIに総評キャリアレポートを作らせる）
  const triggerGameClear = async () => {
    setGameState("game_over");
    setIsGeneratingReport(true);
    setFinalReport("");

    try {
      const repResponse = await fetch("/api/report/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: player.name,
          skills: player.skills,
          xp: player.xp,
          gold: player.gold
        })
      });
      const repData = await repResponse.json();
      setFinalReport(repData.report || "おめでとうございます！ すべてのスキルを極め、グランドマスターとなりました。あなたの学びへの意欲は本物です。");
    } catch (err) {
      console.error(err);
      setFinalReport("おめでとうございます！ すべてのスキルを極め、グランドマスターとなりました。IT・ファイナンス・サイエンス・ビジネスそれぞれの領域でバランスよく高い成果を上げたあなたは、現実社会でも素晴らしいリーダーシップを発揮するでしょう。知の探求を、現実世界でも続けよう！");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // イベントモーダルを閉じた時のステータス反映
  const handleCloseEventModal = () => {
    if (currentEvent) {
      const eff = currentEvent.effects;
      setPlayer((prev) => ({
        ...prev,
        skills: {
          tech: Math.max(0, prev.skills.tech + (eff.tech || 0)),
          finance: Math.max(0, prev.skills.finance + (eff.finance || 0)),
          science: Math.max(0, prev.skills.science + (eff.science || 0)),
          business: Math.max(0, prev.skills.business + (eff.business || 0)),
        },
        xp: Math.max(0, prev.xp + (eff.xp || 0)),
        gold: Math.max(0, prev.gold + (eff.gold || 0))
      }));
      addLog(`✨ イベント効果が適用されました：${currentEvent.effectText}`);
    }
    setModalType(null);
    setCurrentEvent(null);
  };

  // ショップでのアイテム購入
  const handleBuyItem = (item: Item) => {
    if (player.gold < item.cost) {
      alert("ゴールドが足りません！ クイズに正解して稼ぎましょう。");
      return;
    }

    audio.playCoin();
    setPlayer((prev) => ({
      ...prev,
      gold: prev.gold - item.cost,
      inventory: [...prev.inventory, item.id]
    }));

    addLog(`🛍️ ショップで「${item.name}」を ${item.cost}ゴールド で購入しました。`);
  };

  // アイテムの使用
  const handleUseItem = (itemId: string) => {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return;

    audio.playClick();
    
    if (item.effectType === "dice_fixed") {
      setActiveBuff("dice_fixed");
      setBuffItemName(item.name);
      addLog(`🧪「${item.name}」を使用！ 次回のダイスの目が強制的に【3】になります。`);
    } else if (item.effectType === "double_dice") {
      setActiveBuff("double_dice");
      setBuffItemName(item.name);
      addLog(`👟「${item.name}」を使用！ 次回のダイス移動距離が2倍になります。`);
    } else if (item.effectType === "double_gain") {
      setActiveBuff("double_gain");
      setBuffItemName(item.name);
      addLog(`📖「${item.name}」を使用！ 次回獲得する報酬が【2倍】になります。`);
    } else if (item.effectType === "delete_wrong_option") {
      setActiveBuff("delete_wrong_option");
      setBuffItemName(item.name);
      addLog(`📜「${item.name}」を使用！ 次回のクイズでハズレ選択肢が2つ削られます。`);
    }

    setPlayer((prev) => {
      const idx = prev.inventory.indexOf(itemId);
      const nextInv = [...prev.inventory];
      if (idx > -1) {
        nextInv.splice(idx, 1);
      }
      return { ...prev, inventory: nextInv };
    });
  };

  // 休息マスの処理実行
  const handleRestComplete = () => {
    audio.playClick();
    setPlayer((prev) => ({
      ...prev,
      xp: prev.xp + 25,
      gold: prev.gold + 20
    }));
    addLog(`🔋 休息マスでマインドフルネス呼吸を実践。マインドがスッキリし、XP+25、ゴールド+20 を獲得しました。`);
    setModalType(null);
  };

  // リスタート
  const handleRestart = () => {
    audio.playClick();
    setPlayer({
      name: "",
      job: "intern",
      skills: { tech: 0, finance: 0, science: 0, business: 0 },
      xp: 0,
      gold: 150,
      position: 0,
      inventory: [],
      streak: 0
    });
    setLogs(["SkillUp Questにログインしました。学びの旅を始めましょう！"]);
    setGameState('start');
  };

  return (
    <div className="h-[100dvh] max-h-[100dvh] w-full overflow-hidden bg-slate-950 text-slate-100 flex flex-col font-sans select-none selection:bg-emerald-500/30 selection:text-emerald-300">
      
      {/* 共通ナビゲーションヘッダー (極小・超コンパクト化) */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md shrink-0 px-3 py-1 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className="w-5.5 h-5.5 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-md flex items-center justify-center shadow-lg shadow-emerald-500/10">
            <Compass className="w-3.5 h-3.5 text-slate-900" />
          </div>
          <div>
            <h1 className="text-[10px] font-black tracking-wider text-white leading-none">スキルUPクエスト</h1>
            <p className="text-[6px] font-medium text-slate-400 mt-0.5">AI-Powered Dynamic Knowledge Board Game</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {gameState === 'playing' && (
            <button
              onClick={handleRestart}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/50 transition-colors cursor-pointer"
              title="ゲームをリセットしてタイトル画面に戻ります"
            >
              <RotateCcw className="w-2.5 h-2.5 text-slate-400" />
              <span>タイトルに戻る</span>
            </button>
          )}

          <button
            id="toggle-sound"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-1 rounded bg-slate-950/40 hover:bg-slate-800/50 hover:border-slate-700 border border-slate-800/50 transition-all text-slate-400 hover:text-white"
            title={soundEnabled ? "音声をミュート" : "音声を有効化"}
          >
            {soundEnabled ? <Volume2 className="w-2.5 h-2.5 text-emerald-400" /> : <VolumeX className="w-2.5 h-2.5 text-slate-500" />}
          </button>

          {gameState === 'playing' && (
            <div className="flex items-center gap-1 px-2 py-0.2 rounded-full border border-emerald-500/20 bg-emerald-500/5">
              <span className="w-0.5 h-0.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[8px] font-bold text-emerald-400">{player.name}</span>
            </div>
          )}
        </div>
      </header>

      {/* メインステージのレンダリング (画面の最大高さにフィットさせ、はみ出さないように配置) */}
      <main className="flex-1 min-h-0 w-full max-w-[1100px] mx-auto px-2 md:px-3 py-0.5 flex flex-col justify-center overflow-hidden transform scale-100 origin-center">
        
        {/* 1. スタート（ウェルカム）画面 */}
        {gameState === 'start' && (
          <div className="w-full max-w-xl mx-auto bg-slate-900/40 border border-slate-800/80 rounded-2xl p-2.5 md:p-4 shadow-2xl backdrop-blur-sm relative flex flex-col justify-center items-center my-auto">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl" />

            <div className="flex flex-col items-center text-center relative z-10 w-full max-w-lg mx-auto">
              <div className="w-8 h-8 md:w-9 md:h-9 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20 mb-1.5">
                <GraduationCap className="w-5 h-5 md:w-5.5 md:h-5.5 text-slate-950" />
              </div>

              <h2 className="text-sm md:text-base lg:text-lg font-black text-white tracking-tight mb-0.5">学びの旅へ出発しよう</h2>
              <p className="text-[9px] md:text-xs text-slate-400 leading-relaxed mb-2 max-w-md">
                IT・財務・科学・ビジネスの4つの大スキルを鍛え、
                AIゲームマスターが課す試練を乗り越え昇進を目指す
                次世代ナレッジボードゲーム。
              </p>

              <div className="w-full text-left mb-2">
                <span className="text-[10px] md:text-[11px] font-bold text-slate-400 block mb-1.5 text-center">
                  難易度（開始ジョブ）を選択
                </span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 md:gap-2">
                  {(Object.keys(JOBS) as JobLevel[]).map((jobKey) => {
                    const jobInfo = JOBS[jobKey];
                    const isSelected = selectedJob === jobKey;
                    return (
                      <button
                        key={jobKey}
                        type="button"
                        onClick={() => {
                          audio.playClick();
                          setSelectedJob(jobKey);
                        }}
                        className={`p-1.5 md:p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                          isSelected
                            ? "bg-slate-800 border-emerald-500/80 shadow-md shadow-emerald-500/5 text-white scale-[1.01]"
                            : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700/80 hover:text-slate-300"
                        }`}
                      >
                        <span className="text-lg md:text-xl mb-0.5">{jobInfo.icon}</span>
                        <span className="text-[9px] md:text-[10px] font-black">{jobInfo.jpName}</span>
                        <span className="text-[8px] md:text-[9px] text-amber-400 font-bold mt-0.5">
                          {jobKey === 'intern' && '⭐ 1'}
                          {jobKey === 'junior' && '⭐ 2'}
                          {jobKey === 'senior' && '⭐ 3'}
                          {jobKey === 'master' && '⭐ 4'}
                        </span>
                        <span className="text-[7px] md:text-[8px] text-slate-500 mt-0.5">
                          {jobKey === 'intern' && 'XP: 0 / G: 150'}
                          {jobKey === 'junior' && 'XP: 150 / G: 200'}
                          {jobKey === 'senior' && 'XP: 400 / G: 300'}
                          {jobKey === 'master' && 'XP: 800 / G: 500'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="w-full mb-2">
                <button
                  id="start-game-btn"
                  onClick={() => handleStartGame("キッド", selectedJob)}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-[11px] md:text-xs py-2 rounded-lg shadow-lg shadow-emerald-500/10 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                >
                  クエストを開始する
                </button>
              </div>

              {/* チュートリアル（遊び方）折りたたみセクション */}
              <div className="w-full border-t border-slate-800/50 pt-1.5 md:pt-2">
                <button
                  type="button"
                  onClick={() => setIsTutorialOpen(!isTutorialOpen)}
                  className="w-full flex items-center justify-between text-[9px] md:text-[10px] font-bold text-slate-400 hover:text-slate-300 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="w-3 md:w-3.5 h-3 md:h-3.5 text-emerald-400" />
                    <span>チュートリアル (遊び方)</span>
                  </div>
                  <span className="text-[7.5px] md:text-[8.5px] text-slate-500 bg-slate-950 border border-slate-800 px-1 py-0.5 rounded transition-all hover:border-slate-700 hover:text-slate-300">
                    {isTutorialOpen ? "閉じる ▲" : "見る ▼"}
                  </span>
                </button>

                {isTutorialOpen && (
                  <div className="mt-1.5 text-left bg-slate-950/40 border border-slate-800/60 rounded-lg p-2.5 text-[8px] md:text-[9.5px] text-slate-300 space-y-1 max-h-[60px] md:max-h-[85px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800">
                    <div>
                      <span className="font-bold text-emerald-400 block">🏆 クエストの目的</span>
                      <span>すごろくを進みながらクイズに答え、見習いインターンからアソシエイト、シニアへと昇進し、最高位「グランドマスター」の試験突破を目指します！</span>
                    </div>
                    <div>
                      <span className="font-bold text-emerald-400 block">🎲 基本ルール</span>
                      <span>ダイスを振り、止まったマスのカテゴリー（テック・財務・科学・ビジネス）に沿ったAIクイズに解答します。正解するとXP(+)とゴールドを獲得！</span>
                    </div>
                    <div>
                      <span className="font-bold text-emerald-400 block">💰 知恵の市場（常設ショップ）</span>
                      <span>獲得したゴールドで「ダイスの目を3に固定するドリンク」や、クイズで間違えてもやり直せる「お助けカンペ」などの強力アイテムを購入可能です。</span>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* 2. メインゲームダッシュボード (コンパクト化) */}
        {gameState === 'playing' && (
          <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-1.5 h-full min-h-0 overflow-hidden">
            
            {/* 左カラム: プレイヤー情報（ステータス） */}
            <div className="md:col-span-3 flex flex-col gap-1 h-full min-h-0 overflow-y-auto pr-0.5 scrollbar-thin scrollbar-thumb-slate-800">
              
              {/* プロフィールカード */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-1.5 shadow-lg shrink-0 relative overflow-hidden">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <div className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700/80 flex items-center justify-center text-sm shadow-inner">
                    {JOBS[player.job].icon}
                  </div>
                  <div className="text-left">
                    <h3 className="text-[9.5px] font-bold text-slate-300 flex items-center gap-1">
                      <User className="w-2 h-2 text-slate-500" />
                      {player.name}
                    </h3>
                    <div className="flex items-center gap-1 mt-0.2 flex-wrap">
                      <span className="text-[5.5px] font-mono font-bold tracking-wider text-emerald-400 uppercase bg-emerald-500/10 px-0.5 py-0.2 rounded">
                        {JOBS[player.job].name}
                      </span>
                      <span className="text-[6.5px] text-slate-400 shrink-0">
                        ({JOBS[player.job].jpName})
                      </span>
                      <span className="text-[6.5px] text-amber-400 font-bold ml-1 shrink-0">
                        {player.job === 'intern' && '⭐ 1'}
                        {player.job === 'junior' && '⭐ 2'}
                        {player.job === 'senior' && '⭐ 3'}
                        {player.job === 'master' && '⭐ 4'}
                      </span>
                    </div>
                  </div>
                </div>

                {player.streak > 0 && (
                  <div className="flex items-center gap-1 mb-0.5 px-1 py-0.2 rounded bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-orange-500/20 animate-pulse">
                    <Flame className="w-1.5 h-1.5 text-orange-500" />
                    <span className="text-[6.5px] font-bold text-orange-400">
                      {player.streak} 連続正解！
                    </span>
                  </div>
                )}

                <div className="flex flex-col gap-0.5">
                  <div className="text-left">
                    <div className="flex justify-between text-[7.5px] font-bold text-slate-400 mb-0.2">
                      <span>経験値 (XP)</span>
                      <span className="font-mono text-white">{player.xp} XP</span>
                    </div>
                    <div className="w-full bg-slate-950 h-0.5 rounded-full overflow-hidden border border-slate-800/50">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                        style={{ width: `${Math.min(100, (player.xp / 1000) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-slate-950/60 border border-slate-800/80 rounded-lg p-0.5 px-1">
                    <span className="text-[7.5px] font-bold text-slate-400 flex items-center gap-1">
                      <Coins className="w-2 h-2 text-amber-400" />
                      所持資金
                    </span>
                    <span className="text-[10px] font-black font-mono text-amber-400">
                      {player.gold} <span className="text-[6.5px] font-bold text-slate-500">G</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* スキル進捗 (コンパクト化・折りたたみ可能) */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-1.5 shadow-lg shrink-0">
                <button
                  onClick={() => setIsSkillsOpen(!isSkillsOpen)}
                  className="flex items-center justify-between w-full text-[7.5px] font-bold uppercase tracking-wider text-slate-400 focus:outline-none cursor-pointer"
                >
                  <div className="flex items-center gap-1">
                    <span>習得スキル</span>
                    <span className="text-[6.5px] bg-slate-800 px-1 py-0.2 rounded text-slate-300">
                      計: {player.skills.tech + player.skills.finance + player.skills.science + player.skills.business}
                    </span>
                  </div>
                  <span className="text-[6.5px] text-slate-500 bg-slate-950 px-1 py-0.2 rounded border border-slate-800 hover:border-slate-700 hover:text-slate-300 transition-colors">
                    {isSkillsOpen ? "折りたたむ ▲" : "展開する ▼"}
                  </span>
                </button>

                {isSkillsOpen && (
                  <div className="flex flex-col gap-0.5 mt-1 text-left">
                    <div>
                      <div className="flex justify-between text-[6.5px] mb-0.2">
                        <span className="font-semibold text-slate-300 flex items-center gap-0.5">
                          <Code className="w-1.5 h-1.5 text-blue-400" />
                          テック
                        </span>
                        <span className="font-mono font-bold text-blue-400">LV {player.skills.tech}</span>
                      </div>
                      <div className="w-full bg-slate-950 h-0.5 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{ width: `${Math.min(100, (player.skills.tech / 10) * 100)}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[6.5px] mb-0.2">
                        <span className="font-semibold text-slate-300 flex items-center gap-0.5">
                          <TrendingUp className="w-1.5 h-1.5 text-amber-400" />
                          財務
                        </span>
                        <span className="font-mono font-bold text-amber-400">LV {player.skills.finance}</span>
                      </div>
                      <div className="w-full bg-slate-950 h-0.5 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-500" style={{ width: `${Math.min(100, (player.skills.finance / 10) * 100)}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[6.5px] mb-0.2">
                        <span className="font-semibold text-slate-300 flex items-center gap-0.5">
                          <Atom className="w-1.5 h-1.5 text-cyan-400" />
                          科学・健康
                        </span>
                        <span className="font-mono font-bold text-cyan-400">LV {player.skills.science}</span>
                      </div>
                      <div className="w-full bg-slate-950 h-0.5 rounded-full overflow-hidden">
                        <div className="h-full bg-cyan-500" style={{ width: `${Math.min(100, (player.skills.science / 10) * 100)}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[6.5px] mb-0.2">
                        <span className="font-semibold text-slate-300 flex items-center gap-0.5">
                          <Briefcase className="w-1.5 h-1.5 text-rose-400" />
                          ビジネス
                        </span>
                        <span className="font-mono font-bold text-rose-400">LV {player.skills.business}</span>
                      </div>
                      <div className="w-full bg-slate-950 h-0.5 rounded-full overflow-hidden">
                        <div className="h-full bg-rose-500" style={{ width: `${Math.min(100, (player.skills.business / 10) * 100)}%` }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 所持アイテム (コンパクト化・折りたたみ可能) */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-1.5 shadow-lg shrink-0">
                <button
                  onClick={() => setIsItemsOpen(!isItemsOpen)}
                  className="flex items-center justify-between w-full text-[7.5px] font-bold uppercase tracking-wider text-slate-400 focus:outline-none cursor-pointer"
                >
                  <span>所持アイテム ({player.inventory.length})</span>
                  <span className="text-[6.5px] text-slate-500 bg-slate-950 px-1 py-0.2 rounded border border-slate-800 hover:border-slate-700 hover:text-slate-300 transition-colors">
                    {isItemsOpen ? "折りたたむ ▲" : "展開する ▼"}
                  </span>
                </button>

                {isItemsOpen && (
                  <div className="mt-1">
                    {player.inventory.length === 0 ? (
                      <p className="text-[6.5px] text-slate-500 italic py-0.5 text-left">
                        所持なし（ショップマスで購入可能）
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1 max-h-[35px] overflow-y-auto">
                        {player.inventory.map((itemId, idx) => {
                          const item = SHOP_ITEMS.find((i) => i.id === itemId);
                          if (!item) return null;
                          return (
                            <button
                              key={`${itemId}-${idx}`}
                              onClick={() => handleUseItem(itemId)}
                              disabled={isMoving || modalType !== null}
                              className="flex items-center gap-0.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 px-1 py-0.2 rounded text-[6.5px] font-bold text-slate-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                              title={`${item.name}: ${item.description}`}
                            >
                              <span>{item.icon}</span>
                              <span>{item.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {activeBuff && (
                      <div className="mt-1 p-0.5 rounded bg-emerald-500/5 border border-emerald-500/10 text-[6.5px] font-bold text-emerald-400 flex items-center justify-between">
                        <span>✨ 発動: {buffItemName}</span>
                        <span className="text-[4.5px] uppercase px-0.5 py-0.1 bg-emerald-500/20 font-mono animate-pulse rounded">ACTIVE</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

            </div>

            {/* 中央カラム: すごろくボード & アクション */}
            <div className="md:col-span-6 flex flex-col gap-1.5 h-full min-h-0 justify-between overflow-hidden">
              <div className="flex-1 flex items-center justify-center min-h-0 w-full">
                <Board playerPosition={player.position} />
              </div>

              {/* コントローラー (極小・超コンパクト化) */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-1 px-2 shadow-lg flex items-center justify-between gap-2 shrink-0">
                <div className="flex-1 min-h-0 text-left">
                  <h4 className="text-[8.5px] font-black text-white leading-tight mb-0.5">
                    現在地: マス #{player.position} ({BOARD_SPACES[player.position].name})
                  </h4>
                  <p className="text-[7px] text-slate-400 leading-tight line-clamp-1">
                    {BOARD_SPACES[player.position].description}
                  </p>
                  
                  {activeBuff === "dice_fixed" && (
                    <div className="mt-0.5 text-[6px] font-bold text-emerald-400 flex items-center gap-0.5 leading-none">
                      <Sparkles className="w-1.5 h-1.5 animate-spin" />
                      集中力アップ！次は「3」固定
                    </div>
                  )}
                </div>

                <div className="shrink-0">
                  <Dice
                    onRollComplete={handleRollComplete}
                    disabled={isMoving || modalType !== null}
                    fixedValue={activeBuff === "dice_fixed" ? 3 : undefined}
                    compact
                  />
                </div>
              </div>
            </div>

            {/* 右カラム: 冒険ログ */}
            <div className="md:col-span-3 flex flex-col gap-2 h-auto min-h-0 overflow-hidden pr-0.5">
              
              {/* ログ履歴 (折りたたみ可能) - 画面いっぱいに伸ばさず、コンパクトに収める */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-2 shadow-lg flex flex-col h-auto max-h-[180px] md:max-h-[240px] min-h-0 overflow-hidden">
                <button
                  id="toggle-log-btn"
                  onClick={() => setIsLogOpen(!isLogOpen)}
                  className="flex items-center justify-between w-full text-[8px] font-bold uppercase tracking-wider text-slate-400 focus:outline-none cursor-pointer shrink-0 mb-1"
                >
                  <div className="flex items-center gap-1">
                    <FileText className="w-2.5 h-2.5 text-slate-400" />
                    <span>冒険ログ</span>
                  </div>
                  <span className="text-[7px] text-slate-500 bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800 hover:border-slate-700 hover:text-slate-300 transition-colors">
                    {isLogOpen ? "折りたたむ ▲" : "展開する ▼"}
                  </span>
                </button>

                {isLogOpen && (
                  <div className="flex-1 overflow-y-auto pr-0.5 flex flex-col gap-1 mt-0.5 scrollbar-thin scrollbar-thumb-slate-800">
                    {logs.map((log, idx) => (
                      <p key={idx} className="text-[7px] text-slate-300 leading-normal border-b border-slate-800/10 pb-0.5 text-left">
                        {log}
                      </p>
                    ))}
                  </div>
                )}
              </div>

            </div>

          </div>
        )}

        {/* 3. ゲームオーバー（最高ランク達成）画面 */}
        {gameState === 'game_over' && (
          <div className="w-full max-w-2xl mx-auto bg-slate-900/60 border border-slate-800/80 rounded-3xl p-6 shadow-2xl backdrop-blur-md relative overflow-hidden text-center">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-500" />
            
            <div className="flex flex-col items-center relative z-10">
              <div className="w-16 h-16 bg-gradient-to-tr from-amber-400 to-rose-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-amber-500/20 mb-4 animate-bounce">
                <Award className="w-10 h-10 text-slate-950" />
              </div>

              <h2 className="text-xl font-black text-white tracking-tight mb-1">
                🎉 クエスト完全クリア！
              </h2>
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-4">
                GRANDMASTER REACHED
              </p>

              <div className="grid grid-cols-4 gap-2 w-full bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 mb-4">
                <div>
                  <span className="block text-[8px] text-slate-500 font-bold">TECH</span>
                  <span className="text-sm font-black font-mono text-blue-400">LV {player.skills.tech}</span>
                </div>
                <div>
                  <span className="block text-[8px] text-slate-500 font-bold">FINANCE</span>
                  <span className="text-sm font-black font-mono text-amber-400">LV {player.skills.finance}</span>
                </div>
                <div>
                  <span className="block text-[8px] text-slate-500 font-bold">SCIENCE & LIFE</span>
                  <span className="text-sm font-black font-mono text-cyan-400">LV {player.skills.science}</span>
                </div>
                <div>
                  <span className="block text-[8px] text-slate-500 font-bold">BUSINESS</span>
                  <span className="text-sm font-black font-mono text-rose-400">LV {player.skills.business}</span>
                </div>
              </div>

              <div className="w-full text-left bg-slate-950 border border-slate-800/80 rounded-xl p-4 mb-5 max-h-[180px] overflow-y-auto">
                <h3 className="text-[10px] font-black uppercase text-amber-400 tracking-wider mb-2 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  AIキャリア展望・能力分析レポート
                </h3>

                {isGeneratingReport ? (
                  <div className="py-4 flex flex-col items-center justify-center gap-2">
                    <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                    <p className="text-[10px] text-slate-400 animate-pulse">
                      能力レポートをAI生成中...
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {finalReport}
                  </p>
                )}
              </div>

              <button
                id="restart-game-btn"
                onClick={handleRestart}
                className="bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-black text-xs px-6 py-2.5 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                新しいキャラクターで挑戦する
              </button>
            </div>
          </div>
        )}

      </main>

      {/* AIアクションモーダルオーバーレイ (すべて1画面完結、スクロール不要になるよう設計) */}
      <AnimatePresence>
        {modalType !== null && !isModalHidden && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 overflow-hidden">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
            >
              
              {/* ローディングステート */}
              {isLoading ? (
                <div className="p-6 flex flex-col items-center justify-center text-center gap-3">
                  <div className="relative w-10 h-10">
                    <div className="absolute inset-0 border-3 border-emerald-500/20 rounded-full" />
                    <div className="absolute inset-0 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white animate-pulse">AIゲームマスターが試練を生成中...</h3>
                    <p className="text-[9px] text-slate-400 mt-1 max-w-xs leading-normal">
                      プレイヤーの役職【{JOBS[player.job].jpName}】に最適な、知的で実践的なクイズやイベントを考えています。
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col min-h-0">
                  
                  {/* ヘッダー */}
                  <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/40">
                    <div className="flex items-center gap-2">
                      {modalType === "quiz" && <BookOpen className="w-4 h-4 text-blue-400" />}
                      {modalType === "event" && <HelpCircle className="w-4 h-4 text-purple-400" />}
                      {modalType === "promotion" && <Award className="w-4 h-4 text-fuchsia-400" />}
                      {modalType === "shop" && <ShoppingBag className="w-4 h-4 text-emerald-400" />}
                      {modalType === "rest" && <Coffee className="w-4 h-4 text-sky-400" />}
                      
                      <span className="text-xs font-black uppercase tracking-wider text-slate-200">
                        {modalType === "quiz" && `知の試練クイズ [${currentQuiz?.topic || ""}]`}
                        {modalType === "event" && `業界あるあるハプニング [${currentEvent?.title || ""}]`}
                        {modalType === "promotion" && `キャリア昇進試練 [${currentPromotion?.topic || ""}]`}
                        {modalType === "shop" && "お助けアイテムショップ"}
                        {modalType === "rest" && "マインドフルネス休息"}
                        {modalType === "start_pass" && "スタート地点通過ボーナス"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {apiError && (
                        <span className="text-[9px] text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">
                          オフラインモード
                        </span>
                      )}

                      <button
                        onClick={() => setIsModalHidden(true)}
                        className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 transition-colors border border-slate-700/50 cursor-pointer"
                        title="一時的に試練を閉じてマップを確認します"
                      >
                        <EyeOff className="w-3 h-3 text-emerald-400" />
                        <span>マップを見る</span>
                      </button>
                    </div>
                  </div>

                  {/* コンテンツエリア (スクロール可能) */}
                  <div className="p-4 overflow-y-auto flex-1 min-h-0">
                    
                    {/* クイズ試練 / 昇格試練 */}
                    {(modalType === "quiz" || modalType === "promotion") && (() => {
                      const quiz = modalType === "quiz" ? currentQuiz : currentPromotion;
                      if (!quiz) return null;
                      
                      // カンペアイテムの使用チェック (2つ間違った選択肢を伏せる)
                      let disabledOptions: number[] = [];
                      if (activeBuff === "delete_wrong_option" && !isAnswered) {
                        const wrongIndices = quiz.options
                          .map((_, i) => i)
                          .filter((i) => i !== quiz.answerIndex);
                        // ランダムに2つ選択
                        disabledOptions = wrongIndices.sort(() => 0.5 - Math.random()).slice(0, 2);
                      }

                      return (
                        <div className="flex flex-col gap-4">
                          <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                            難易度: {JOBS[player.job].jpName}（
                            {player.job === 'intern' && '⭐ 1'}
                            {player.job === 'junior' && '⭐ 2'}
                            {player.job === 'senior' && '⭐ 3'}
                            {player.job === 'master' && '⭐ 4'}
                            ）向け
                          </p>
                          <h4 className="text-sm font-bold text-white leading-relaxed bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                            {quiz.question}
                          </h4>

                          <div className="grid grid-cols-1 gap-2.5 mt-2">
                            {quiz.options.map((opt, idx) => {
                              const isSelected = selectedAnswer === idx;
                              const isCorrect = idx === quiz.answerIndex;
                              const isWrong = isSelected && !isCorrect;
                              const showCorrect = isAnswered && isCorrect;
                              const isOptionDisabled = disabledOptions.includes(idx);

                              return (
                                <button
                                  key={idx}
                                  id={`quiz-option-${idx}`}
                                  onClick={() => {
                                    handleAnswerQuiz(idx, modalType === "promotion");
                                    if (activeBuff === "delete_wrong_option") {
                                      setActiveBuff(null);
                                      setBuffItemName(null);
                                    }
                                  }}
                                  disabled={isAnswered || isOptionDisabled}
                                  className={`w-full text-left p-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer
                                    ${isOptionDisabled ? "opacity-30 border-slate-800 bg-slate-950/30 cursor-not-allowed" : ""}
                                    ${!isAnswered && !isOptionDisabled ? "border-slate-800 bg-slate-950 hover:bg-slate-800 hover:border-slate-700" : ""}
                                    ${isSelected && isCorrect ? "border-emerald-500 bg-emerald-500/10 text-emerald-400" : ""}
                                    ${isWrong ? "border-rose-500 bg-rose-500/10 text-rose-400" : ""}
                                    ${showCorrect && !isSelected ? "border-emerald-500/50 bg-emerald-500/5 text-emerald-400 animate-pulse" : ""}
                                  `}
                                >
                                  <span>{idx + 1}. {opt}</span>
                                  {isAnswered && isCorrect && <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />}
                                  {isAnswered && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>

                          {/* 解説の表示 */}
                          {isAnswered && (
                            <motion.div
                              initial={{ opacity: 0, y: 5 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="mt-4 p-4 rounded-xl bg-slate-950 border border-slate-800"
                            >
                              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1 mb-1.5">
                                <Sparkles className="w-3.5 h-3.5" />
                                AIゲームマスターの解説・成長のポイント
                              </span>
                              <p className="text-[11px] text-slate-300 leading-relaxed">
                                {quiz.explanation}
                              </p>
                              
                              <button
                                id="close-quiz-btn"
                                onClick={() => setModalType(null)}
                                className="mt-4 w-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-2 rounded-xl border border-slate-700 transition-colors cursor-pointer"
                              >
                                理解して次のターンへ進む
                              </button>
                            </motion.div>
                          )}
                        </div>
                      );
                    })()}

                    {/* イベントマス */}
                    {modalType === "event" && currentEvent && (
                      <div className="flex flex-col gap-4">
                        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 leading-relaxed">
                          <p className="text-xs text-slate-300">
                            {currentEvent.story}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/20 flex flex-col gap-1 text-center">
                          <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">
                            イベント結果
                          </span>
                          <span className="text-xs font-bold text-white">
                            {currentEvent.effectText}
                          </span>
                        </div>

                        <button
                          id="close-event-btn"
                          onClick={handleCloseEventModal}
                          className="mt-2 w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs py-2.5 rounded-xl shadow-lg transition-colors cursor-pointer"
                        >
                          状況を受け入れて進む
                        </button>
                      </div>
                    )}

                    {/* ショップマス */}
                    {modalType === "shop" && (
                      <div className="flex flex-col gap-4">
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          「知恵の市場」に止まりました！
                          手に入れたコインを投資して、難局を乗り切るための最高のお助けアイテムを選びましょう。
                        </p>

                        <div className="grid grid-cols-1 gap-2.5">
                          {SHOP_ITEMS.map((item) => {
                            const canAfford = player.gold >= item.cost;
                            const hasItemCount = player.inventory.filter(id => id === item.id).length;

                            return (
                              <div
                                key={item.id}
                                className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-center justify-between gap-4"
                              >
                                <div className="flex-1">
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <span className="text-lg">{item.icon}</span>
                                    <span className="text-xs font-bold text-white">{item.name}</span>
                                    {hasItemCount > 0 && (
                                      <span className="text-[8px] bg-emerald-500/20 text-emerald-400 px-1 py-0.2 rounded font-bold font-mono">
                                        所持: {hasItemCount}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[9px] text-slate-400 leading-normal">
                                    {item.description}
                                  </p>
                                </div>

                                <div className="text-right shrink-0">
                                  <span className="block text-[10px] font-black font-mono text-amber-400 mb-1.5">
                                    {item.cost} G
                                  </span>
                                  <button
                                    onClick={() => handleBuyItem(item)}
                                    disabled={!canAfford}
                                    className={`px-3 py-1 rounded text-[10px] font-bold transition-all cursor-pointer
                                      ${canAfford
                                        ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                                        : "bg-slate-900 text-slate-600 cursor-not-allowed"
                                      }
                                    `}
                                  >
                                    購入
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          id="close-shop-btn"
                          onClick={() => setModalType(null)}
                          className="mt-3 w-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-2 rounded-xl transition-colors cursor-pointer"
                        >
                          ショップを去る
                        </button>
                      </div>
                    )}

                    {/* 休息マス */}
                    {modalType === "rest" && (
                      <div className="flex flex-col items-center text-center gap-4 py-3">
                        <div className="w-14 h-14 bg-sky-500/10 rounded-full flex items-center justify-center text-3xl">
                          🧘‍♀️
                        </div>

                        <div>
                          <h4 className="text-sm font-bold text-white">マインドフルネス呼吸法の実践</h4>
                          <p className="text-[11px] text-slate-400 mt-1 max-w-xs leading-relaxed">
                            深く息を吸い、そしてゆっくりと吐き出します。
                            焦りや雑念を取り除き、自己認知能力を回復しましょう。
                          </p>
                        </div>

                        <div className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl">
                          <p className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1">
                            リフレッシュ効果
                          </p>
                          <span className="text-xs font-bold text-white">
                            経験値(XP) +25 、 ゴールド +20
                          </span>
                        </div>

                        <button
                          id="close-rest-btn"
                          onClick={handleRestComplete}
                          className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs py-2.5 rounded-xl shadow-lg transition-colors cursor-pointer"
                        >
                          心身を整えて再開する
                        </button>
                      </div>
                    )}

                    {/* スタート地点通過・着地 */}
                    {modalType === "start_pass" && (
                      <div className="flex flex-col items-center text-center gap-4 py-3">
                        <div className="w-14 h-14 bg-emerald-500/10 rounded-full flex items-center justify-center text-3xl">
                          🚩
                        </div>

                        <div>
                          <h4 className="text-sm font-bold text-white">スタート地点への帰還・通過</h4>
                          <p className="text-[11px] text-slate-400 mt-1 max-w-xs leading-relaxed">
                            おめでとうございます！ ボードを1周して新たな学びのサイクルが始まります。
                            成果給とインセンティブが支給されました。
                          </p>
                        </div>

                        <div className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl">
                          <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">
                            基本支給報酬
                          </p>
                          <span className="text-xs font-bold text-white">
                            基本給 +100 ゴールド / 追加経験値 +30 XP
                          </span>
                        </div>

                        <button
                          id="close-start-pass-btn"
                          onClick={() => setModalType(null)}
                          className="w-full bg-emerald-500 text-slate-950 font-bold text-xs py-2.5 rounded-xl shadow-lg transition-colors cursor-pointer"
                        >
                          報酬を受け取って進む
                        </button>
                      </div>
                    )}

                  </div>

                </div>
              )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* モーダルが一時的に隠されている場合の再表示用フローティングバナー */}
      <AnimatePresence>
        {isModalHidden && modalType !== null && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 border-2 border-emerald-500/80 rounded-xl p-2.5 px-4 shadow-2xl backdrop-blur-md flex items-center gap-4 text-left max-w-sm w-[90%]"
          >
            <div className="flex-1 min-h-0">
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block mb-0.5">
                試練が進行中
              </span>
              <p className="text-[8px] text-slate-300 leading-tight truncate">
                {modalType === "quiz" && `知の試練クイズ [${currentQuiz?.topic || ""}]`}
                {modalType === "promotion" && `キャリア昇進試練 [${currentPromotion?.topic || ""}]`}
                {modalType === "event" && `ハプニング [${currentEvent?.title || ""}]`}
                {modalType === "shop" && "お助けアイテムショップ"}
                {modalType === "rest" && "マインドフルネス休息"}
                {modalType === "start_pass" && "スタート地点通過ボーナス"}
              </p>
            </div>
            <button
              onClick={() => setIsModalHidden(false)}
              className="shrink-0 flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10px] px-3 py-1.5 rounded-lg shadow-md hover:shadow-emerald-500/20 transition-all cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>試練に戻る</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
