/**
 * Voice Input Widget - Chrome Extension Content Script
 *
 * すべてのテキストフィールドに音声入力ウィジェットを適用します
 */

(function() {
    'use strict';

    // 拡張機能の有効/無効状態
    let isEnabled = true;
    let widgets = [];

    // Kuromojiトークナイザー（共有）
    let kuromojiTokenizer = null;

    /**
     * Kuromojiの初期化
     */
    function initKuromoji() {
        console.log('[VoiceInput] Kuromoji読み込み開始');
        // Chrome拡張機能内のKuromojiを読み込み
        const script = document.createElement('script');
        script.src = chrome.runtime.getURL('lib/kuromoji.js');
        script.onload = () => {
            console.log('[VoiceInput] Kuromoji.jsロード完了');
            if (typeof kuromoji !== 'undefined') {
                const dicPath = chrome.runtime.getURL('dict/');
                console.log('[VoiceInput] 辞書パス:', dicPath);
                kuromoji.builder({ dicPath: dicPath }).build((err, tokenizer) => {
                    if (err) {
                        console.error('[VoiceInput] Kuromoji初期化エラー:', err);
                        return;
                    }
                    kuromojiTokenizer = tokenizer;
                    console.log('[VoiceInput] Kuromoji初期化完了');

                    // Kuromoji初期化後にウィジェットを適用
                    applyToAllTextFields();
                });
            } else {
                console.error('[VoiceInput] kuromojiオブジェクトが見つかりません');
            }
        };
        script.onerror = (error) => {
            console.error('[VoiceInput] Kuromoji.js読み込みエラー:', error);
        };
        document.head.appendChild(script);
    }

    /**
     * テキストフィールドかどうかを判定
     */
    function isTextField(element) {
        const tagName = element.tagName.toLowerCase();

        // textarea は常に対象
        if (tagName === 'textarea') {
            return true;
        }

        // input の場合は type を確認
        if (tagName === 'input') {
            const type = (element.getAttribute('type') || 'text').toLowerCase();
            const textTypes = ['text', 'search', 'email', 'url', 'tel'];
            return textTypes.includes(type);
        }

        // contenteditable な要素も対象
        if (element.isContentEditable) {
            return true;
        }

        return false;
    }

    /**
     * 要素にユニークIDを付与
     */
    function assignUniqueId(element) {
        if (!element.id) {
            element.id = 'voice-input-field-' + Math.random().toString(36).substr(2, 9);
        }
        return element.id;
    }

    /**
     * すべてのテキストフィールドにウィジェットを適用
     */
    function applyToAllTextFields() {
        if (!isEnabled) return;

        // すべてのテキストフィールドを取得
        const textFields = document.querySelectorAll('input, textarea, [contenteditable="true"]');

        textFields.forEach(field => {
            // テキストフィールドでない場合はスキップ
            if (!isTextField(field)) {
                return;
            }

            // 既にウィジェットが適用されている場合はスキップ
            if (field.hasAttribute('data-voice-input-enabled')) {
                return;
            }

            // 非表示の要素はスキップ
            const style = window.getComputedStyle(field);
            if (style.display === 'none' || style.visibility === 'hidden') {
                return;
            }

            // 親要素を準備（position: relative が必要）
            const parent = field.parentElement;
            if (parent && window.getComputedStyle(parent).position === 'static') {
                parent.style.position = 'relative';
            }

            // ユニークIDを付与
            const fieldId = assignUniqueId(field);

            // ウィジェットを作成
            try {
                const widget = new VoiceInputWidget({
                    targetIds: [fieldId],
                    position: 'inline',
                    triggerText: '🎤',
                    activeText: '●',
                    maxLength: 200,
                    extractNoun: true,
                    kuromojiTokenizer: kuromojiTokenizer // content.jsで初期化したトークナイザーを渡す
                });

                widgets.push(widget);
                field.setAttribute('data-voice-input-enabled', 'true');

                console.log('[VoiceInput] ウィジェット適用:', fieldId);
            } catch (error) {
                console.error('[VoiceInput] ウィジェット作成エラー:', error);
            }
        });
    }

    /**
     * すべてのウィジェットを削除
     */
    function removeAllWidgets() {
        widgets.forEach(widget => {
            if (widget && typeof widget.destroy === 'function') {
                widget.destroy();
            }
        });
        widgets = [];

        // data属性を削除
        document.querySelectorAll('[data-voice-input-enabled]').forEach(field => {
            field.removeAttribute('data-voice-input-enabled');
        });

        console.log('[VoiceInput] すべてのウィジェットを削除しました');
    }

    /**
     * 動的に追加される要素を監視
     */
    function observeDOMChanges() {
        const observer = new MutationObserver((mutations) => {
            if (!isEnabled) return;

            let shouldUpdate = false;

            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        if (isTextField(node) || node.querySelector('input, textarea, [contenteditable="true"]')) {
                            shouldUpdate = true;
                        }
                    }
                });
            });

            if (shouldUpdate) {
                // デバウンス処理（連続して実行されないように）
                clearTimeout(observer.timeout);
                observer.timeout = setTimeout(() => {
                    applyToAllTextFields();
                }, 500);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    /**
     * ストレージから設定を取得
     */
    function loadSettings() {
        chrome.storage.sync.get(['voiceInputEnabled'], (result) => {
            isEnabled = result.voiceInputEnabled !== false; // デフォルトはtrue

            if (isEnabled) {
                initKuromoji();
            }
        });
    }

    /**
     * メッセージリスナー（ポップアップからの制御）
     */
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'toggle') {
            isEnabled = request.enabled;

            if (isEnabled) {
                initKuromoji();
            } else {
                removeAllWidgets();
            }

            sendResponse({ success: true });
        }
    });

    /**
     * 初期化
     */
    function init() {
        console.log('[VoiceInput] Content script loaded');

        // 設定を読み込んで開始
        loadSettings();

        // DOM変更を監視
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', observeDOMChanges);
        } else {
            observeDOMChanges();
        }
    }

    // 実行
    init();
})();
