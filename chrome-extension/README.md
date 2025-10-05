# Voice Input Widget - Chrome Extension

すべてのWebページのテキストフィールドに音声入力機能を追加するChrome拡張機能

## 特徴

- 🎤 **自動適用**: ページ内のすべてのテキストフィールドに音声入力ボタンを自動配置
- 💬 **日本語対応**: 日本語の音声認識と形態素解析（Kuromoji）
- 🔄 **動的対応**: JavaScriptで追加される要素も自動検出
- ⚙️ **簡単切り替え**: ポップアップから簡単にオン/オフ切り替え

## インストール方法

### 開発者モードでインストール

1. Chrome を開いて `chrome://extensions/` にアクセス
2. 右上の「デベロッパーモード」を有効化
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. `chrome-extension` フォルダを選択

### アイコン画像について

現在のバージョンではアイコン設定を省略しているため、アイコンなしで動作します。必要に応じて、manifest.jsonに以下を追加してアイコンを設定できます：

```json
"icons": {
  "16": "icons/icon16.png",
  "48": "icons/icon48.png",
  "128": "icons/icon128.png"
}
```

## 使い方

### 基本的な使い方

1. 拡張機能をインストール
2. 任意のWebページを開く
3. テキストフィールドの右端に🎤ボタンが表示される
4. ボタンにマウスホバーで音声入力開始
5. 音声認識結果がテキストフィールドに入力される

### オン/オフ切り替え

1. Chromeツールバーの拡張機能アイコンをクリック
2. ポップアップのトグルスイッチで有効/無効を切り替え
3. 設定は自動的に保存される

## 対象となるフィールド

以下の要素に自動的に音声入力ボタンが追加されます：

- `<input type="text">`
- `<input type="search">`
- `<input type="email">`
- `<input type="url">`
- `<input type="tel">`
- `<textarea>`
- `<div contenteditable="true">`

## 動作要件

### ブラウザ
- Google Chrome（推奨）
- Microsoft Edge

### 権限
- **activeTab**: 現在のタブへのアクセス
- **storage**: 設定の保存
- **host_permissions**: すべてのWebサイトでの動作

## ファイル構成

```
chrome-extension/
├── manifest.json          # 拡張機能の設定
├── content.js            # メインスクリプト（自動挿入）
├── popup.html            # ポップアップUI
├── popup.js              # ポップアップの動作
├── voice-input-widget.js # ウィジェット本体
├── voice-input-widget.css # スタイル
└── icons/                # アイコン画像（要準備）
```

## 技術仕様

### 使用ライブラリ
- **Web Speech API**: 音声認識
- **Kuromoji.js**: 日本語形態素解析

### 主な機能
- テキストフィールドの自動検出
- MutationObserverによる動的要素の監視
- Chrome Storage APIによる設定管理
- インラインボタン配置（40x40px）

## トラブルシューティング

### 音声認識が動作しない
- ChromeまたはEdgeを使用していますか？
- マイク権限を許可していますか？
- HTTPSサイトまたはlocalhostですか？

### ボタンが表示されない
1. 拡張機能が有効になっているか確認
2. ページをリロード
3. デベロッパーツールでエラーを確認

### 一部のフィールドに適用されない
- フィールドが非表示（display: none）の場合は対象外
- カスタムコンポーネントの場合は検出できない可能性

## 開発

### デバッグ方法

1. `chrome://extensions/` で「詳細」→「バックグラウンドページを検証」
2. 各ページで右クリック→「検証」→Consoleタブで `[VoiceInput]` ログを確認

### ビルド不要

この拡張機能はビルドプロセス不要で動作します。ファイルを直接編集して使用できます。

## ライセンス

ISC

## 作者

Generated with Claude Code
