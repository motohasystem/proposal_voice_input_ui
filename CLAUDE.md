# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

音声入力で日本語の名詞を抽出し、3つのテキストエリアに循環表示するWebアプリケーション。

## 実行方法

```bash
# 依存パッケージのインストール
npm install

# ローカルサーバーで起動（Web Speech API用にlocalhost必須）
python -m http.server 8000
# ブラウザで http://localhost:8000 にアクセス
```

**重要**: Chrome/Edgeブラウザを使用すること（Braveはデフォルトで音声認識APIが無効）

## アーキテクチャ

### 音声認識フロー

1. **トリガー**: 中央ブロックにマウスホバー → `recognition.start()`
2. **音声認識**: Web Speech API（`ja-JP`）が音声をテキスト化
3. **形態素解析**: Kuromoji.jsで日本語トークン化
4. **単語抽出**: `extractAndDisplayWords()`が名詞のみを抽出・結合
5. **表示**: 3つのテキストエリアに循環表示（`currentWordIndex`で管理）

### 名詞結合ロジック（app.js:110-140）

- 連続する名詞・接頭詞・接尾辞を1単語として結合
- 途中の記号（スペース等）は無視して結合を継続
- 例: `["1000", "円", " ", "チャーシュー"]` → `"1000円チャーシュー"`
- 最大20文字まで（`currentNoun.length <= 20`）

### 状態管理

- `isRecording`: ホバー中のみtrueで音声認識を処理
- `kuromojiTokenizer`: 初期化後にnullでないことを確認してから使用
- `currentWordIndex`: 0→1→2→0の循環で次の入力先を決定

## デバッグ

コンソールログで以下を確認可能:
- `全トークン:` - Kuromojiの形態素解析結果
- `抽出された単語:` - 最終的に表示される単語配列

## ブラウザ互換性

- Chrome/Edge推奨（Web Speech API完全対応）
- Braveは音声認識が無効化されているため不可
- HTTPSまたはlocalhostでのみ動作
