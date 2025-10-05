/**
 * Voice Input Widget - Popup Script
 *
 * 拡張機能のオン/オフを切り替えるポップアップUI
 */

const toggle = document.getElementById('enableToggle');
const statusDiv = document.getElementById('status');

// 初期状態を読み込み
chrome.storage.sync.get(['voiceInputEnabled'], (result) => {
    const isEnabled = result.voiceInputEnabled !== false; // デフォルトはtrue
    toggle.checked = isEnabled;
    updateStatus(isEnabled);
});

// トグルの変更を監視
toggle.addEventListener('change', () => {
    const isEnabled = toggle.checked;

    // 設定を保存
    chrome.storage.sync.set({ voiceInputEnabled: isEnabled }, () => {
        updateStatus(isEnabled);

        // アクティブなタブに変更を通知
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, {
                    action: 'toggle',
                    enabled: isEnabled
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        console.log('ページの再読み込みが必要です');
                    }
                });
            }
        });
    });
});

// ステータス表示を更新
function updateStatus(isEnabled) {
    if (isEnabled) {
        statusDiv.textContent = '有効';
        statusDiv.className = 'status enabled';
    } else {
        statusDiv.textContent = '無効';
        statusDiv.className = 'status disabled';
    }
}
