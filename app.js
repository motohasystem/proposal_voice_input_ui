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

// 音声認識の初期化
if (SpeechRecognition) {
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
        if (event.error === 'network') {
            isRecording = false;
            trigger.classList.remove('active');
            trigger.querySelector('.trigger-text').textContent = 'ホバーで音声入力';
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
    alert('お使いのブラウザは音声認識に対応していません。Chrome等をご利用ください。');
}

// トリガーブロックのイベント
trigger.addEventListener('mouseenter', () => {
    if (!isRecording && recognition) {
        isRecording = true;
        trigger.classList.add('active');
        trigger.querySelector('.trigger-text').textContent = '音声入力中...';
        recognitionArea.classList.add('visible'); // 吹き出し表示
        recognition.start();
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
    const tokens = kuromojiTokenizer.tokenize(text);

    console.log('全トークン:', tokens.map(t => `${t.surface_form}(${t.pos})`));

    // 連続する名詞・接頭詞・接尾辞を結合（記号・空白は無視）
    const words = [];
    let currentNoun = '';

    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        const surface = token.surface_form.trim();

        console.log(`トークン${i}: "${token.surface_form}" (${token.pos}), trim後: "${surface}"`);

        if (token.pos === '名詞' || token.pos === '接頭詞' || token.pos === '接尾辞') {
            currentNoun += surface;
            console.log(`  → currentNoun: "${currentNoun}"`);
        } else if (token.pos === '記号') {
            // 記号は無視（名詞が続く可能性があるので currentNoun はリセットしない）
            console.log(`  → 記号を無視`);
            continue;
        } else {
            // 名詞以外（動詞、助詞など）が来たら区切り
            console.log(`  → 区切り currentNoun: "${currentNoun}", length: ${currentNoun.length}`);
            if (currentNoun && currentNoun.length <= 20) {
                words.push(currentNoun);
            }
            currentNoun = '';
        }
    }
    // 最後の名詞を追加
    console.log(`ループ終了後 currentNoun: "${currentNoun}", length: ${currentNoun.length}`);
    if (currentNoun && currentNoun.length <= 20) {
        words.push(currentNoun);
    }

    console.log('抽出された単語:', words);

    // 抽出した単語を順番にテキストエリアに表示
    words.forEach(word => {
        wordInputs[currentWordIndex].value = word;
        currentWordIndex = (currentWordIndex + 1) % 3; // 0, 1, 2を循環
    });

    // 単語を入力したら吹き出しをクリア
    if (words.length > 0) {
        recognitionText.textContent = '';
    }
}
