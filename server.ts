/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// 1. クイズ/クエスト生成API
app.post("/api/quest/generate", async (req, res) => {
  const { category, jobName, playerSkills } = req.body;

  try {
    const categoryJp: Record<string, string> = {
      tech: "テクノロジー（IT・プログラミング・DX・AI）",
      finance: "ファイナンス（資産運用・経済・会計・税金）",
      science: "サイエンス＆ライフ（科学的思考・健康・ロジカルシンキング）",
      business: "ビジネス＆キャリア（マーケティング・マネジメント・仕事術）"
    };

    const targetCategory = categoryJp[category] || category;

    const prompt = `あなたは知育・キャリア成長すごろくゲーム「SkillUp Quest」のAIゲームマスター兼ファシリテーターです。
プレイヤーの職業ランクは「${jobName}」です。
プレイヤーが止まったマス：${targetCategory}

このプレイヤーに向けて、スキルと知識が実際に身につく、実践的で知的な4択クイズ（またはシチュエーションに応じた最適な判断を選ぶ意思決定クイズ）を日本語で1問作成してください。

難易度は、プレイヤーの職業「${jobName}」にふさわしいものにしてください：
- インターンレベル：基礎概念、用語の意味、日常よくある簡単な状況判断
- ジュニアレベル：実務での適用、一般的な業務知識、データや図表の基礎読解
- シニアレベル：応用的なトラブルシュート、管理職としての意思決定、複数因子の考慮、戦略的選択
- マスターレベル：極めて高度な専門知識、重大なインシデント・市場の変化への対応、俯瞰的な経営・論理的判断

【仕様】
1. question: プレイヤーを引き込むような具体的かつ実践的な問い。
2. options: 4つの選択肢。紛らわしくも学びになる選択肢。
3. answerIndex: 正解のインデックス (0, 1, 2, 3 のいずれか)。
4. explanation: 読者が「なるほど！」と感銘を受け、本当に知識やスキルがアップするような詳細な解説。なぜそれが正解なのか、不正解の選択肢はなぜ不適切なのか、これを実務や私生活にどう活かすべきかをしっかりと解説してください。`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: {
              type: Type.STRING,
              description: "クイズのトピック・テーマ（例: JavaScriptの非同期処理, NISAの基本、睡眠の科学など）"
            },
            question: {
              type: Type.STRING,
              description: "クイズの問題文"
            },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4つの選択肢の配列（要素数は必ず4つ）"
            },
            answerIndex: {
              type: Type.INTEGER,
              description: "正解の選択肢のインデックス (0 〜 3)"
            },
            explanation: {
              type: Type.STRING,
              description: "詳細で教育的、スキルアップにつながる解説文"
            }
          },
          required: ["topic", "question", "options", "answerIndex", "explanation"]
        }
      }
    });

    const quizData = JSON.parse(response.text.trim());
    quizData.category = category;
    res.json(quizData);
  } catch (error: any) {
    console.error("Error generating quiz:", error);
    res.status(500).json({
      error: "クイズの生成中にエラーが発生しました。",
      details: error.message,
      // フォールバック用のクイズ
      fallback: {
        category,
        topic: "基礎知識",
        question: "継続的な自己成長において、最も効果的とされている手法はどれですか？",
        options: [
          "一度に大量の勉強をしてしばらく休む",
          "毎日短時間でも継続し、学んだことを実践（アウトプット）する",
          "他人の意見を全て鵜呑みにする",
          "ひたすら本を読むだけで満足する"
        ],
        answerIndex: 1,
        explanation: "学習効率を高めるには、インプット（読む・聞く）だけでなく、実践（アウトプット）すること、そして少しずつでも毎日「継続」することが脳科学的にも最も効果的とされています。"
      }
    });
  }
});

// 2. イベント生成API
app.post("/api/event/generate", async (req, res) => {
  const { jobName, playerSkills } = req.body;

  try {
    const prompt = `あなたはゲーム「SkillUp Quest」のストーリーテラーです。
プレイヤーの職業ランクは「${jobName}」で、現在の各スキル値は ${JSON.stringify(playerSkills)} です。

プレイヤーの身に起きる、実用的で学びがあり、かつクスッと笑えるような「仕事・投資・健康・サイエンス」に関連した『業界あるあるイベント』または『日常生活でのライフハックイベント』を日本語で1つ作成してください。

【イベント例】
- 最新のAI生産性ツールを導入して作業効率が劇的にアップした
- 急な円安・物価高への対策として自分の家計ポートフォリオを見直した
- 睡眠改善デバイスを導入して集中力とコンディションが極限まで高まった
- 会議でアジェンダを作らずに進行しようとして迷走したが、ファシリテーションスキルで切り抜けた

【結果（効果）の仕様】
- tech, finance, science, business の4つのスキルの増減（1〜3ポイント程度、あるいは変動なし 0）
- xp（経験値）の獲得（20 〜 80ポイント程度）
- gold（お金/知識コイン）の増減（-50 〜 100ポイント程度、マイナスもあり得る）
プレイヤーの「職業：${jobName}」に応じた内容と報酬テキスト（effectText）を生成してください。`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "イベントのタイトル"
            },
            story: {
              type: Type.STRING,
              description: "イベントのストーリー・状況説明（200文字以内、学びや気づきが含まれるもの）"
            },
            effectText: {
              type: Type.STRING,
              description: "ゲーム内への効果の具体的な説明（例: 「最新ツールの活用でTech+2、XP+40を獲得！」）"
            },
            effects: {
              type: Type.OBJECT,
              properties: {
                tech: { type: Type.INTEGER, description: "テックスキルの変化値" },
                finance: { type: Type.INTEGER, description: "ファイナンススキルの変化値" },
                science: { type: Type.INTEGER, description: "サイエンススキルの変化値" },
                business: { type: Type.INTEGER, description: "ビジネススキルの変化値" },
                xp: { type: Type.INTEGER, description: "経験値の変化値" },
                gold: { type: Type.INTEGER, description: "ゴールドの変化値（負の値もあり）" }
              },
              required: ["tech", "finance", "science", "business", "xp", "gold"]
            }
          },
          required: ["title", "story", "effectText", "effects"]
        }
      }
    });

    const eventData = JSON.parse(response.text.trim());
    res.json(eventData);
  } catch (error: any) {
    console.error("Error generating event:", error);
    res.status(500).json({
      error: "イベントの生成中にエラーが発生しました。",
      details: error.message,
      fallback: {
        title: "読書の秋",
        story: "話題のビジネス新書と資産運用の本をじっくり読み、新たなインスピレーションを得ました。",
        effectText: "すべてのスキルが1上昇し、XPを30獲得した！",
        effects: {
          tech: 1,
          finance: 1,
          science: 1,
          business: 1,
          xp: 30,
          gold: -10
        }
      }
    });
  }
});

// 3. 転職（昇格）チェックポイント試練 API
app.post("/api/promotion/generate", async (req, res) => {
  const { currentJob, targetJob, playerSkills } = req.body;

  try {
    const prompt = `あなたは「SkillUp Quest」のキャリア面接官兼グランドマスターです。
プレイヤーは「${currentJob}」から「${targetJob}」への転職・昇格を望んでいます。
現在のスキル：${JSON.stringify(playerSkills)}

この昇格をかけた『最終昇格試練』として、実際のビジネスシーンや実務で役立つ、最高にスリリングな状況判断クイズ（4択）を日本語で1問作成してください。
テーマは、インターンからジュニアなら「基本的な仕事の報連相、タスク管理」、ジュニアからシニアなら「不確実な状況下での意思決定、対立するステークホルダーとの対話」、シニアからマスターなら「全社的なリスクテイク、イノベーション創出、組織の仕組みづくり」など、転職レベルに応じた最高の「総合試練」にしてください。`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: {
              type: Type.STRING,
              description: "試練のテーマ（例: プロジェクト炎上時のエスカレーション, 新規事業への投資判断など）"
            },
            question: {
              type: Type.STRING,
              description: "昇格をかけた問題文・シチュエーション設定"
            },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4つの選択肢の配列（要素数は必ず4つ）"
            },
            answerIndex: {
              type: Type.INTEGER,
              description: "最も適切な「リーダーシップ」「スキル」を示す正解インデックス"
            },
            explanation: {
              type: Type.STRING,
              description: "昇格試験にふさわしい、マインドセットやフレームワークに基づいた深いプロフェッショナルな解説文"
            }
          },
          required: ["topic", "question", "options", "answerIndex", "explanation"]
        }
      }
    });

    const promotionData = JSON.parse(response.text.trim());
    res.json(promotionData);
  } catch (error: any) {
    console.error("Error generating promotion quest:", error);
    res.status(500).json({
      error: "昇格試練の生成中にエラーが発生しました。",
      details: error.message,
      fallback: {
        topic: "リーダーシップの基礎",
        question: "プロジェクトの進捗が予定より遅れていることに気づきました。チームリーダーとして最初にとるべき行動はどれですか？",
        options: [
          "遅れを取り戻すために、とにかくメンバーに深夜残業を強制する",
          "現状の遅れの根本原因を分析し、タスクの優先順位を整理して、現実的な代替案とともに迅速に関係者へ共有する",
          "遅れがバレないように報告を先延ばしにする",
          "自分だけで全てのタスクを抱え込んで解決しようとする"
        ],
        answerIndex: 1,
        explanation: "プロジェクト管理とリーダーシップにおいては、「客観的な現状分析」「迅速なエスカレーション（報告・相談）」「現実的な優先順位付けと解決策の提示」が不可欠です。感情的な対応や抱え込み、隠蔽は最もリスクを高めます。"
      }
    });
  }
});

// 4. クリア時のキャリアレポート（総評）生成API
app.post("/api/report/generate", async (req, res) => {
  const { name, skills, xp, gold } = req.body;

  try {
    const prompt = `あなたは「SkillUp Quest」のメインAIファシリテーター兼グランドキャリアコンサルタントです。
プレイヤーの「${name}」が、見事すごろくを完走し、すべての昇格試練を乗り越えて最高役職「賢者グランドマスター」の称号を手に入れました！

【プレイヤーの最終成績】
- プレイヤー名: ${name}
- テクノロジー（IT）スキル: LV ${skills.tech}
- ファイナンス（財務）スキル: LV ${skills.finance}
- サイエンス＆ライフ（健康・論理）スキル: LV ${skills.science}
- ビジネス＆キャリア（経営・戦略）スキル: LV ${skills.business}
- 獲得XP: ${xp} XP
- 最終ゴールド: ${gold} GOLD

このプレイヤーの功績を称え、彼らがゲーム内で鍛え上げたスキルバランス（得意分野・苦手分野など）を精緻に分析した「あなた専用のオリジナルキャリア展望・能力分析フィードバックレポート（総評）」を日本語で親切かつプロフェッショナルなトーンで作成してください。

【出力仕様】
- 得意分野（レベルが最も高いスキルなど）に応じたオリジナルの二つ名・キャリアスタイル（例: 「テック特化型のイノベーション技術リーダー」「ビジネス＆ファイナンスを極めた敏腕起業家」「バランスに優れた総合経営ストラテジスト」など）を名付けてください。
- なぜそのスキルバランスがこれからの現実社会（AI時代、激変する資本主義、ウェルビーイングの重要性）において強い武器になるのかを解説。
- 最後に、「知の探求を、現実世界でも続けよう！」という熱く感動的な一文で締めくくってください。
- 文字数は300文字〜500文字程度で、Markdown（太字など）を適度に使って読みやすく整理してください。`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ report: response.text.trim() });
  } catch (error: any) {
    console.error("Error generating career report:", error);
    res.status(500).json({
      error: "レポートの生成中にエラーが発生しました。",
      details: error.message,
      report: `おめでとうございます、${name}さん！ すべてのスキルを磨き、グランドマスターに到達しました。

あなたの磨き上げたパラメータ（Tech: LV ${skills.tech}, Finance: LV ${skills.finance}, Science: LV ${skills.science}, Business: LV ${skills.business}）は、現代社会を賢くサバイブし、周囲を導くトップリーダーにふさわしいものです。

特に、IT（テクノロジー）とビジネス・投資（ファイナンス）の並び立つ知見は、新たなイノベーションを現実のものにする強力な推進力となるでしょう。

知の探求を、現実世界でも続けよう！`
    });
  }
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
