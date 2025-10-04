// Web Speech API
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isRecording = false;
let currentWordIndex = 0;
let kuromojiTokenizer = null;

// DOM要素
const trigger = document.getElementById('trigger');
const recognitionArea = document.getElementById('recognition-area');
const recognitionText = document.getElementById('recognition-text');
const wordInputs = [
    document.getElementById('word1'),
    document.getElementById('word2'),
    document.getElementById('word3')
];

// Kuromojiの初期化
kuromoji.builder({ dicPath: "node_modules/kuromoji/dict/" }).build((err, tokenizer) => {
    if (err) {
        console.error('Kuromoji初期化エラー:', err);
        return;
    }
    kuromojiTokenizer = tokenizer;
    console.log('Kuromoji初期化完了');
});

// 音声認識の可用性チェック
let speechRecognitionAvailable = false;

if (SpeechRecognition) {
    // APIの存在を確認後、実際に使用可能かテスト
    try {
        const testRecognition = new SpeechRecognition();
        testRecognition.lang = 'ja-JP';
        speechRecognitionAvailable = true;
        console.log('音声認識API利用可能');
    } catch (e) {
        console.error('音声認識API初期化エラー:', e);
        speechRecognitionAvailable = false;
    }
}

// 音声認識の初期化
if (speechRecognitionAvailable) {
    recognition = new SpeechRecognition();
    recognition.lang = 'ja-JP';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
        if (!isRecording) return; // ホバー中のみ処理

        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }

        // 認識結果を下部に表示
        recognitionText.textContent = finalTranscript || interimTranscript;

        // 確定した音声のみ処理
        if (finalTranscript && kuromojiTokenizer) {
            extractAndDisplayWords(finalTranscript);
        }
    };

    recognition.onerror = (event) => {
        console.error('音声認識エラー:', event.error);
        if (event.error === 'network' || event.error === 'not-allowed') {
            // ネットワークエラーまたはマイク権限拒否（ブラウザのブロック含む）
            isRecording = false;
            trigger.classList.remove('active');
            recognitionArea.classList.remove('visible');
            showUnsupportedMessage();
        }
    };

    recognition.onend = () => {
        if (isRecording) {
            // ホバー中は自動再開（エラー後は再開しない）
            try {
                recognition.start();
            } catch (e) {
                console.error('再開エラー:', e);
                isRecording = false;
                trigger.classList.remove('active');
                trigger.querySelector('.trigger-text').textContent = 'ホバーで音声入力';
            }
        }
    };
} else {
    // 音声認識が利用できない場合
    showUnsupportedMessage();
}

// 音声認識が利用できない場合のメッセージ表示
function showUnsupportedMessage() {
    trigger.style.cursor = 'not-allowed';
    trigger.style.opacity = '0.6';
    trigger.querySelector('.trigger-text').innerHTML = '音声認識が利用できません<br><small style="font-size: 12px;">Chrome、Edge、またはSafariをご利用ください</small>';
}

// トリガーブロックのイベント
trigger.addEventListener('mouseenter', () => {
    if (!speechRecognitionAvailable) return; // 音声認識が利用できない場合は何もしない

    if (!isRecording && recognition) {
        isRecording = true;
        trigger.classList.add('active');
        trigger.querySelector('.trigger-text').textContent = '音声入力中...';
        recognitionArea.classList.add('visible'); // 吹き出し表示

        try {
            recognition.start();
        } catch (e) {
            console.error('音声認識開始エラー:', e);
            showUnsupportedMessage();
        }
    }
});

trigger.addEventListener('mouseleave', () => {
    if (isRecording && recognition) {
        isRecording = false;
        trigger.classList.remove('active');
        trigger.querySelector('.trigger-text').textContent = 'ホバーで音声入力';
        recognitionArea.classList.remove('visible'); // 吹き出し非表示
        recognitionText.textContent = ''; // 認識結果をクリア
        recognition.stop();
    }
});

// 単語抽出と表示
function extractAndDisplayWords(text) {
    console.log('認識テキスト:', text, 'length:', text.length);

    let wordToDisplay = text;

    // 20文字を超える場合のみ、最初の連続名詞を抽出
    if (text.length > 20) {
        const tokens = kuromojiTokenizer.tokenize(text);
        console.log('全トークン:', tokens.map(t => `${t.surface_form}(${t.pos})`));

        // テキスト内の最初の連続名詞句を探す
        let foundNoun = '';
        let currentNoun = '';

        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            const surface = token.surface_form.trim();

            if (token.pos === '名詞' || token.pos === '接頭詞' || token.pos === '接尾辞') {
                currentNoun += surface;
            } else if (token.pos === '記号' && currentNoun) {
                // 名詞の途中の記号は無視して続行
                continue;
            } else {
                // 名詞以外が来たら、それまでの名詞をチェック
                if (currentNoun && currentNoun.length <= 20) {
                    foundNoun = currentNoun;
                    break; // 最初の有効な名詞句を見つけたら終了
                }
                currentNoun = '';
            }
        }

        // ループ終了後、最後の名詞もチェック
        if (!foundNoun && currentNoun && currentNoun.length <= 20) {
            foundNoun = currentNoun;
        }

        if (foundNoun) {
            wordToDisplay = foundNoun;
            console.log('20文字超のため最初の名詞句を抽出:', foundNoun);
        } else {
            // 名詞句が見つからない場合は元のテキストを使用
            wordToDisplay = text;
            console.log('名詞句が見つからないため元のテキストを使用');
        }
    }

    console.log('表示する単語:', wordToDisplay);

    // テキストエリアに表示
    wordInputs[currentWordIndex].value = wordToDisplay;
    currentWordIndex = (currentWordIndex + 1) % 3; // 0, 1, 2を循環

    // 単語を入力したら吹き出しをクリア
    recognitionText.textContent = '';
}
