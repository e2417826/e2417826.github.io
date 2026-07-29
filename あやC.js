// --- 1. 暗号化処理のコア関数 ---

// パスワードから256ビットのAES鍵を生成
async function generateKey(password) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        "raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: enc.encode("unique-salt-1234"),
            iterations: 100000,
            hash: "SHA-256"
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt"]
    );
}

// テキストを本物のAES-GCM (256-bit) で暗号化
async function encryptText(text, password) {
    const key = await generateKey(password);
    const enc = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(12)); // 初期化ベクター(IV)
    
    const encryptedBuffer = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        enc.encode(text)
    );
    
    // ArrayBuffer を安全に 16進数（HEX）文字列に変換する処理
    const byteArray = new Uint8Array(encryptedBuffer);
    const hexString = Array.from(byteArray)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
        
    return hexString;
}

// --- 2. イベント制御・画面書き換え ---

window.addEventListener('DOMContentLoaded', () => {
    // 画面が読み込まれてから0.5秒後にポップアップを表示
    setTimeout(async () => {
        const userConsent = confirm("⚠️ セキュリティ要求\nWeb Crypto API（AES-256）を用いた暗号化処理を実行してページをロックしますか？\n（※安全なジョーク演出です）");
        
        if (userConsent) {
            const password = "my-secret-pass"; // 暗号化キーのベース
            
            // 対象となるテキスト要素を取得（見出し・段落・リスト・テーブルなど）
            const targetElements = document.querySelectorAll('p, li, td, h2');

            // 非同期で順番に暗号化して表示を書き換える
            for (let el of targetElements) {
                const originalText = el.textContent.trim();
                
                // 子要素（aタグなど）を巻き込まないテキストのみを対象にする
                if (originalText.length > 0 && el.children.length === 0) {
                    try {
                        const cipherHex = await encryptText(originalText, password);
                        // 暗号化された16進数文字列の一部を表示
                        el.textContent = `[AES-256-GCM: ${cipherHex.slice(0, 32)}...]`;
                        el.style.color = "#e63946"; // 暗号化を示す赤色
                        el.style.fontFamily = "monospace"; // プログラミング風フォント
                        el.style.wordBreak = "break-all";
                    } catch (e) {
                        console.error("暗号化エラー:", e);
                    }
                }
            }

            // --- リンクの処理: href を保存して無効化、リンクテキストも暗号化表示にする ---
            const anchors = document.querySelectorAll('a');
            for (let a of anchors) {
                const href = a.getAttribute('href');
                if (href) {
                    a.dataset.originalHref = href;
                    try {
                        const cipherHref = await encryptText(href, password);
                        a.dataset.encryptedHref = cipherHref;
                    } catch (e) {
                        console.error('リンク暗号化エラー:', e);
                    }
                }
                a.removeAttribute('href');
                a.style.pointerEvents = 'none';
                a.style.cursor = 'not-allowed';

                // リンクテキストが単独なら暗号化表示に置き換え
                if (a.children.length === 0) {
                    const txt = a.textContent.trim();
                    if (txt.length > 0) {
                        try {
                            const cipherText = await encryptText(txt, password);
                            a.textContent = `[AES-LINK: ${cipherText.slice(0, 32)}...]`;
                            a.style.color = '#e63946';
                            a.style.fontFamily = 'monospace';
                            a.style.wordBreak = 'break-all';
                        } catch (e) {
                            console.error('リンクテキスト暗号化エラー:', e);
                        }
                    }
                }
            }

            // --- 画像の処理: src を data 属性に保存してプレースホルダ表示 ---
            const imgs = document.querySelectorAll('img');
            for (let img of imgs) {
                try {
                    const orig = img.src;
                    img.dataset.originalSrc = orig;
                    const cipherImg = await encryptText(orig, password).catch(e => { console.error('画像URL暗号化エラー:', e); return ''; });
                    if (cipherImg) img.dataset.encryptedSrc = cipherImg;
                    // 透明な1x1 GIF に差し替えしてクリック無効化
                    img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
                    img.style.opacity = '0.25';
                    img.style.filter = 'grayscale(100%)';
                    img.style.pointerEvents = 'none';
                    img.alt = 'Encrypted media';

                    const note = document.createElement('div');
                    note.textContent = `[Encrypted media: ${ (img.dataset.encryptedSrc||'').slice(0,32) }...]`;
                    note.style.fontFamily = 'monospace';
                    note.style.color = '#e63946';
                    note.style.wordBreak = 'break-all';
                    img.parentNode.insertBefore(note, img.nextSibling);
                } catch (e) {
                    console.error('画像処理エラー:', e);
                }
            }

            // --- 埋め込み（iframe 等）の処理: src を保存して無効化、プレースホルダを表示 ---
            const iframes = document.querySelectorAll('iframe');
            for (let f of iframes) {
                try {
                    const orig = f.src;
                    f.dataset.originalSrc = orig;
                    const cipherFrame = await encryptText(orig, password).catch(e => { console.error('iframe URL暗号化エラー:', e); return ''; });
                    if (cipherFrame) f.dataset.encryptedSrc = cipherFrame;
                    f.removeAttribute('src');
                    f.style.opacity = '0.25';
                    f.style.pointerEvents = 'none';

                    const note = document.createElement('div');
                    note.textContent = `[Encrypted embed: ${ (f.dataset.encryptedSrc||'').slice(0,32) }...]`;
                    note.style.fontFamily = 'monospace';
                    note.style.color = '#e63946';
                    note.style.wordBreak = 'break-all';
                    f.parentNode.insertBefore(note, f.nextSibling);
                } catch (e) {
                    console.error('埋め込み処理エラー:', e);
                }
            }

            alert("🔒 ページ内のテキストが Web Crypto API (AES-256-GCM) によって暗号化されました！\n※ページをリロード（F5）すると元に戻ります。");
        }
    }, 500);
});