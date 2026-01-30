/**
 * 札幌市 賃料推定アプリ
 * アプリケーションロジック
 */

// ========================================
// 状態管理
// ========================================

const state = {
    // ステップ1: 場所
    ward: '',           // 区
    distance: 0,        // 札幌駅距離（km）

    // ステップ2: 物件情報
    layout: '',         // 間取り
    area: 0,            // 専有面積（m²）
    age: 0,             // 築年数

    // ステップ3: 詳細情報
    floor: 4,           // 階数
    walk: 5,            // 徒歩分
    structure: '木造以外', // 構造
    buildingType: 'マンション', // 物件種類

    // 設備（アイコン） - 初期状態は全て未選択
    elevator: false,
    autoLock: false,
    separateToilet: false,
    aircon: false,
    parking: false,
    pet: false,
    stove: false,
    stove: false,
    wifi: false,

    // 実家賃（比較用）
    actualRent: null
};

// ========================================
// 初期化
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    initWardSelection();
    initSliders();
    initRoomTabs();
    initPillButtons();
    initToggleButtons();
    initFeatureIcons();
    initNewBuildButton();
    checkApiHealth();

    // 初期表示のためにタブ1を選択状態にしておく
    filterRoomButtons('1');

    // スライダー初期化 (少し遅延させてレイアウト確定後に実行)
    setTimeout(updateAllSliderVisuals, 100);
});

// ヘルスチェック
async function checkApiHealth() {
    try {
        const response = await fetch('https://rent-predict-api-759546141996.asia-northeast1.run.app/health');
        const data = await response.json();
        console.log('API Health:', data);
    } catch (e) {
        console.warn('API Health Check Failed', e);
    }
}

// ========================================
// 区選択初期化
// ========================================

function initWardSelection() {
    const wardOptions = document.querySelectorAll('.ward-option');
    wardOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            // 見た目の更新（排他制御）
            wardOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');

            // ラジオボタンの更新とstate更新
            const radio = opt.querySelector('input[type="radio"]');
            if (radio) {
                radio.checked = true;
                state.ward = radio.value;
            }
        });
    });
}


// ========================================
// スライダー初期化・背景更新・吹き出し
// ========================================

function updateSliderVisuals(slider) {
    // 背景色更新
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const val = parseFloat(slider.value);

    const percentage = (val - min) / (max - min); // 0.0 - 1.0 (bg用)
    const percentage100 = percentage * 100;

    slider.style.background = `linear-gradient(to right, var(--primary) ${percentage100}%, var(--gray-200) ${percentage100}%)`;

    // 吹き出し更新
    const container = slider.parentNode;
    const tooltipId = slider.id + 'Tooltip';
    const tooltip = document.getElementById(tooltipId);

    if (tooltip) {
        // 値の更新
        let unit = '';
        if (slider.id === 'distance') unit = 'Km';
        else if (slider.id === 'area') unit = 'm²';
        else if (slider.id === 'age') unit = '年';

        let displayValue = val;
        if (slider.id === 'distance') {
            displayValue = val.toFixed(1);
        }

        tooltip.innerHTML = `${displayValue}<span class="unit-small">${unit}</span>`;

        // スタイル切り替え
        // ドラッグ中ではなく、かつ一度でも操作された(interacted)場合に確定スタイル
        const isDragging = slider.dataset.dragging === 'true';
        const isInteracted = slider.dataset.interacted === 'true';

        if (!isDragging && isInteracted) {
            tooltip.classList.add('confirmed');
        } else {
            tooltip.classList.remove('confirmed');
        }

        // 位置制御（はみ出し防止）
        const containerWidth = container.offsetWidth;
        if (containerWidth > 0) {
            // tooltipの幅を取得
            const tooltipWidth = tooltip.offsetWidth || 80;

            // つまみの幅: CSSで 3.5vh と定義されている
            let thumbWidth = window.innerHeight * 0.035;

            // ガード
            if (thumbWidth < 24) thumbWidth = 24;
            if (thumbWidth > 40) thumbWidth = 40;

            const thumbHalf = thumbWidth / 2;
            const thumbCenter = thumbHalf + (containerWidth - thumbWidth) * percentage;

            // 吹き出し左端の理想位置
            let leftPos = thumbCenter - (tooltipWidth / 2);

            // クランプ処理
            const maxLeft = containerWidth - tooltipWidth;
            leftPos = Math.max(0, Math.min(maxLeft, leftPos));

            tooltip.style.left = `${leftPos}px`;

            // 矢印位置補正（ユーザー指摘「右にずれている」対応で -1px）
            const arrowRelPos = thumbCenter - leftPos - 1.0;
            tooltip.style.setProperty('--arrow-left', `${arrowRelPos}px`);
            tooltip.style.setProperty('--arrow-left', `${arrowRelPos}px`);
        }
    }

    // 新築ボタンとの連動 (双方向)
    if (slider.id === 'age') {
        const btn = document.getElementById('newBuildBtn');
        if (btn) {
            const val = parseFloat(slider.value);
            // 値が0、かつ一度でも操作されている場合のみアクティブ
            if (val === 0 && slider.dataset.interacted === 'true') {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        }
    }
}

function updateAllSliderVisuals() {
    document.querySelectorAll('.slider').forEach(updateSliderVisuals);
}

function initSliders() {
    const sliders = ['distance', 'area', 'age'];

    sliders.forEach(id => {
        const slider = document.getElementById(id);
        if (slider) {
            let rafId;

            // ドラッグ開始
            const startHandler = (e) => {
                e.target.dataset.dragging = 'true';
                e.target.dataset.interacted = 'true'; // 操作開始フラグ
                updateSliderVisuals(e.target);
            };

            slider.addEventListener('mousedown', startHandler);
            slider.addEventListener('touchstart', startHandler, { passive: true });

            // ドラッグ中
            slider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                state[id] = val;

                if (rafId) cancelAnimationFrame(rafId);
                rafId = requestAnimationFrame(() => {
                    updateSliderVisuals(e.target);
                    rafId = null;
                });
            });

            // ドラッグ終了（確定）
            const endHandler = (e) => {
                e.target.dataset.dragging = 'false';

                if (rafId) cancelAnimationFrame(rafId);
                rafId = null;

                updateSliderVisuals(e.target);
            };

            slider.addEventListener('change', endHandler);
            slider.addEventListener('mouseup', endHandler);
            slider.addEventListener('touchend', endHandler);
            slider.addEventListener('pointerup', endHandler);
            slider.addEventListener('pointercancel', endHandler);
        }
    });
}

// リサイズ時にも再計算
window.addEventListener('resize', () => {
    requestAnimationFrame(updateAllSliderVisuals);
});

// ========================================
// 間取りタブ & ボタン初期化
// ========================================

function initRoomTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const roomCount = tab.dataset.roomCount;
            filterRoomButtons(roomCount);
        });
    });
}

function filterRoomButtons(roomCount) {
    const batns = document.querySelectorAll('.pill-btn[data-group]');
    batns.forEach(btn => {
        if (btn.dataset.group === roomCount) {
            btn.classList.remove('hidden');
        } else {
            btn.classList.add('hidden');
        }
    });
}

function initPillButtons() {
    const pillBtns = document.querySelectorAll('.pill-btn[data-layout]');
    pillBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            pillBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.layout = btn.dataset.layout;
        });
    });
}

// ========================================
// 構造・種類トグル初期化
// ========================================

function initToggleButtons() {
    const structureBtns = document.querySelectorAll('.toggle-btn[data-structure]');
    structureBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            structureBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.structure = btn.dataset.structure;
        });
    });

    const typeBtns = document.querySelectorAll('.toggle-btn[data-type]');
    typeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            typeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.buildingType = btn.dataset.type;
        });
    });
}

// ========================================
// 設備アイコン初期化
// ========================================

function initFeatureIcons() {
    const iconOptions = document.querySelectorAll('.icon-option[data-feature]');
    iconOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            opt.classList.toggle('active');
            const feature = opt.dataset.feature;
            const isActive = opt.classList.contains('active');

            if (state.hasOwnProperty(feature)) {
                state[feature] = isActive;
            }
        });
    });
}

// ========================================
// 新築ボタン初期化
// ========================================

function initNewBuildButton() {
    const btn = document.getElementById('newBuildBtn');
    if (btn) {
        const handler = (e) => {
            // touchstart時の重複発火防止（clickも呼ばれる可能性があるため）
            if (e.type === 'touchstart') e.preventDefault();

            const slider = document.getElementById('age');
            if (slider) {
                // プログラムによる変更なのでdraggingはfalse
                slider.dataset.dragging = 'false';
                slider.dataset.interacted = 'true'; // 操作済みとする
                slider.value = 0;

                // inputイベント発火（state更新用）
                slider.dispatchEvent(new Event('input'));

                // inputイベント内でrafが予約されるが、dataset.dragging=falseなので
                // updateSliderVisuals内で確定スタイルが適用されるはず
                // 念のため即時更新も呼ぶ
                updateSliderVisuals(slider);
            }
        };

        btn.addEventListener('click', handler);
        btn.addEventListener('touchstart', handler, { passive: false });
    }
}

// ========================================
// ステッパー値調整
// ========================================

function adjustValue(type, delta) {
    if (type === 'floor') {
        state.floor = Math.max(1, Math.min(50, state.floor + delta));
        document.getElementById('floorValue').textContent = state.floor;
    } else if (type === 'walk') {
        state.walk = Math.max(1, Math.min(60, state.walk + delta));
        document.getElementById('walkValue').textContent = state.walk;
    }
}

// ========================================
// 画面遷移
// ========================================

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    window.scrollTo(0, 0);
}

function goToStep(step) {
    if (step === 2) {
        // ステップ1バリデーション
        const selectedWard = document.querySelector('input[name="ward"]:checked');
        if (!selectedWard) {
            showMessage('区を選択してください', true);
            return;
        }
        state.ward = selectedWard.value;
    }

    if (step === 3) {
        // ステップ2バリデーション
        if (!state.layout) {
            showMessage('間取りを選択してください', true);
            return;
        }
    }

    showScreen('step' + step);

    // プログレスバー更新（画面描画後に実行してアニメーションさせる）
    let progress = '0%';
    if (step === 2) progress = '33%';
    if (step === 3) progress = '66%';

    setTimeout(() => {
        document.querySelectorAll('.card').forEach(c => c.style.setProperty('--progress', progress));
    }, 50);

    if (step === 1 || step === 2) {
        // 画面切り替えアニメーション後に位置再計算
        setTimeout(updateAllSliderVisuals, 100);
    }
}

function resetForm() {
    // 全ダイアログを閉じる
    closeDialog();
    closeConfirmDialog();

    document.querySelectorAll('input[name="ward"]').forEach(r => r.checked = false);
    document.querySelectorAll('.ward-option').forEach(o => o.classList.remove('active'));
    document.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));

    // 状態リセット
    state.ward = '';
    state.layout = '';
    state.distance = 0;
    state.area = 0;
    state.age = 0;
    state.floor = 4;
    state.walk = 5;

    // アイコン状態リセット（全てオフ）
    const features = ['elevator', 'autoLock', 'separateToilet', 'aircon', 'parking', 'pet', 'stove', 'wifi'];
    features.forEach(f => state[f] = false);

    document.querySelectorAll('.icon-option').forEach(opt => {
        opt.classList.remove('active');
    });

    // スライダーリセット
    document.querySelectorAll('.slider').forEach(slider => {
        slider.value = 0;
        slider.dataset.dragging = 'false';
        delete slider.dataset.interacted; // 操作フラグ削除
        updateSliderVisuals(slider);
    });

    document.getElementById('floorValue').textContent = '4';
    document.getElementById('walkValue').textContent = '5';

    const tab1 = document.querySelector('.tab-btn[data-room-count="1"]');
    if (tab1) tab1.click();

    updateAllSliderVisuals();
    updateAllSliderVisuals();

    // 入力値リセット (New)
    const actualInput = document.getElementById('actualRentInput');
    if (actualInput) actualInput.value = '';

    const addressInput = document.getElementById('addressInput');
    if (addressInput) addressInput.value = '';

    // ★ グロー効果を復活させる
    const wrapper = document.querySelector('.address-input-wrapper');
    if (wrapper) wrapper.classList.remove('has-value');

    const distBtn = document.getElementById('calcDistanceBtn');
    if (distBtn) {
        distBtn.disabled = false;
        distBtn.textContent = '入力';
    }

    const addrMsg = document.getElementById('addressMessage');
    if (addrMsg) {
        addrMsg.innerHTML = '';
        addrMsg.style.display = 'none';
    }

    state.actualRent = null;

    // 引数がなければホームに戻る（デフォルト）
    if (arguments[0] !== true) {
        showScreen('home');
    } else {
        showScreen('step1');
    }

    // プログレスバーリセット（アニメーションのため遅延）
    setTimeout(() => {
        document.querySelectorAll('.card').forEach(c => c.style.setProperty('--progress', '0%'));
    }, 50);

    // UI表示更新後に再度位置計算（吹き出し位置ズレ防止・コンテナサイズ確定後）
    requestAnimationFrame(() => {
        updateAllSliderVisuals();
    });
}

// ========================================
// 構造変換
// ========================================

function convertStructure(structure, buildingType) {
    if (structure === '木造') return '木造';
    if (buildingType === 'マンション') return 'RC';
    return '鉄骨';
}

// ========================================
// フォーム送信・API呼び出し
// ========================================

async function submitForm() {
    showScreen('loading');

    const structure = convertStructure(state.structure, state.buildingType);

    const requestData = {
        inputs: {
            "区": state.ward,
            "札幌駅距離": state.distance,
            "専有面積": state.area,
            "築年数": state.age,
            "徒歩分": state.walk,
            "階数": state.floor,
            "エレベーター": state.elevator,
            "構造": structure,
            "間取り": state.layout,
            "独立洗面台": state.separateToilet,
            "オートロック": state.autoLock
        }
    };

    console.log('API Request:', requestData);

    try {
        const response = await fetch('https://rent-predict-api-759546141996.asia-northeast1.run.app/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData)
        });

        if (!response.ok) throw new Error(`API Error: ${response.status}`);

        const data = await response.json();
        console.log('API Response:', data);

        // あえて長く表示させるための演出（1.5秒待機）
        const displayStart = Date.now();
        const minWait = 1500; // 1.5秒

        // 前回の編集IDや入力内容をリセット（不具合防止）
        const editingIdInput = document.getElementById('editingPropertyId');
        if (editingIdInput) editingIdInput.value = '';
        const nameInput = document.getElementById('savePropertyName');
        if (nameInput) nameInput.value = '';
        const urlInput = document.getElementById('savePropertyUrl');
        if (urlInput) urlInput.value = '';

        const loadingText = document.querySelector('.loading-text');
        if (loadingText) loadingText.textContent = '計算中…';

        const rentValue = Math.round(data.pred_rent_yen);
        const formattedRent = rentValue.toLocaleString('ja-JP');
        document.getElementById('resultValue').textContent = formattedRent;

        if (state.actualRent !== null && state.actualRent > 0) {
            calculateJudgment(state.actualRent, rentValue);
            document.getElementById('judgmentArea').style.display = 'block';
        } else {
            document.getElementById('judgmentArea').style.display = 'none';
        }

        initSaveButtonState();

        const elapsed = Date.now() - displayStart;
        const remaining = Math.max(0, minWait - elapsed);

        setTimeout(() => {
            showScreen('result');
            // プログレスバー100%
            setTimeout(() => {
                document.querySelectorAll('.card').forEach(c => {
                    c.style.setProperty('--progress', '100%');
                });
                const resultBar = document.querySelector('#result .progress-bar-fill');
                if (resultBar) {
                    resultBar.style.width = '100%';
                    resultBar.style.backgroundColor = 'var(--primary)';
                }
            }, 100);
        }, remaining);

    } catch (error) {
        console.error('API Error:', error);
        document.getElementById('errorMessage').textContent = '通信に失敗しました。';
        showScreen('error');
    }
}

// ==========================================
// 距離自動計算ロジック (New)
// ==========================================

const GOOGLE_MAPS_API_KEY = "AIzaSyBSqvQrkteCD2LoHGxio5Wp6XGLQlt2fO8"; // ユーザー提供キー
const SAPPORO_STATION = { lat: 43.0686606, lng: 141.3507552 }; // 札幌駅座標

document.getElementById('calcDistanceBtn').addEventListener('click', async () => {
    const addressInput = document.getElementById('addressInput');
    const address = addressInput.value.trim();
    const messageEl = document.getElementById('addressMessage');

    // リセット
    messageEl.style.display = 'none';
    messageEl.textContent = '';
    messageEl.style.color = 'var(--primary)';

    if (!address) {
        showMessage('住所を入力してください', true);
        return;
    }

    try {
        // ボタンをローディング状態に
        const btn = document.getElementById('calcDistanceBtn');
        const originalText = btn.textContent;
        btn.textContent = '...';
        btn.disabled = true;

        // Geocoding API呼び出し
        // language=ja を追加して日本語の結果を確実に取得
        const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_MAPS_API_KEY}&language=ja`);
        const data = await response.json();

        if (data.status === 'OK' && data.results.length > 0) {
            const result = data.results[0];
            const location = result.geometry.location;

            // ----------------------------------------
            // 1. 距離計算 & スライダー更新
            // ----------------------------------------
            const distance = calculateHaversineDistance(
                SAPPORO_STATION.lat, SAPPORO_STATION.lng,
                result.geometry.location.lat, result.geometry.location.lng
            );

            // 距離をスライダーに反映 (最大20kmでクランプ)
            const finalDistance = Math.min(Math.round(distance * 10) / 10, 20);

            const slider = document.getElementById('distance');
            slider.value = finalDistance;
            state.distance = finalDistance;

            // UI更新
            // valueセット済みなので、inputイベントでstate更新
            // 自動入力なのでdraggingはfalse
            slider.dataset.dragging = 'false';
            slider.dataset.interacted = 'true'; // 操作済みとする
            slider.dispatchEvent(new Event('input'));
            updateSliderVisuals(slider);

            // ----------------------------------------
            // 2. 区の自動判別 & 選択 (New)
            // ----------------------------------------
            let detectedWard = '';

            // APIの住所コンポーネントから「区」を探す
            if (result.address_components) {
                for (const component of result.address_components) {
                    if (component.long_name.endsWith('区')) {
                        detectedWard = component.long_name;
                        break;
                    }
                }
            }

            // 見つからなければ入力文字列から簡易検索
            if (!detectedWard) {
                const wards = ['中央区', '北区', '東区', '白石区', '豊平区', '南区', '西区', '厚別区', '手稲区', '清田区'];
                for (const w of wards) {
                    if (address.includes(w)) {
                        detectedWard = w;
                        break;
                    }
                }
            }

            // UIへの反映
            if (detectedWard) {
                const radio = document.querySelector(`input[name="ward"][value="${detectedWard}"]`);
                if (radio) {
                    radio.checked = true;
                    state.ward = detectedWard;

                    document.querySelectorAll('.ward-option').forEach(o => o.classList.remove('active'));
                    const label = radio.closest('.ward-option');
                    if (label) label.classList.add('active');
                }
            }

            showMessage(`入力完了: ${detectedWard ? detectedWard + ' / ' : ''}約${finalDistance}km`, false);

            // ★ 入力完了: グロー効果を消す
            const wrapper = document.querySelector('.address-input-wrapper');
            if (wrapper) wrapper.classList.add('has-value');

            // ★ フィードバック強化: 自動入力された項目をハイライト
            highlightAutoFilledItems(detectedWard);

        } else {
            showMessage('住所が見つかりませんでした', true);
        }

        // ボタン復帰
        btn.textContent = originalText;
        btn.disabled = false;

    } catch (error) {
        console.error('Geocoding Error:', error);
        showMessage('通信エラーが発生しました', true);
        document.getElementById('calcDistanceBtn').textContent = '入力';
        document.getElementById('calcDistanceBtn').disabled = false;
    }
});

// ★ 自動入力された項目をハイライトする関数
function highlightAutoFilledItems(detectedWard) {
    // 区ボタンをハイライト
    if (detectedWard) {
        const wardOption = document.querySelector(`.ward-option.active`);
        if (wardOption) {
            wardOption.classList.add('highlight-pulse');
            setTimeout(() => wardOption.classList.remove('highlight-pulse'), 1500);
        }
    }

    // 距離スライダーをハイライト
    const distanceSlider = document.getElementById('distance');
    if (distanceSlider) {
        const sliderContainer = distanceSlider.closest('.slider-container');
        if (sliderContainer) {
            sliderContainer.classList.add('highlight-pulse');
            setTimeout(() => sliderContainer.classList.remove('highlight-pulse'), 1500);
        }
    }
}

// ダイアログ表示
// ダイアログ表示
function showMessage(text, isError) {
    const dialog = document.getElementById('customDialog');
    const messageEl = document.getElementById('dialogMessage');
    const iconWrapper = document.querySelector('.dialog-icon-wrapper');
    const svg = document.querySelector('.dialog-icon-svg');

    if (!dialog || !messageEl || !svg) return;

    messageEl.textContent = text;

    if (isError) {
        iconWrapper.style.backgroundColor = '#FFEBEE'; // 赤薄
        iconWrapper.style.color = '#E57373'; // 赤
        // 注意アイコン（！）
        svg.innerHTML = '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>';
    } else {
        iconWrapper.style.backgroundColor = 'var(--primary-light)';
        iconWrapper.style.color = 'var(--primary)';
        // チェックアイコン（✓）
        svg.innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>';
    }

    dialog.classList.add('active');
}

function closeDialog() {
    const dialog = document.getElementById('customDialog');
    if (dialog) {
        dialog.classList.remove('active');
    }
}

// 戻る確認ダイアログ
function confirmBackToHome() {
    const dialog = document.getElementById('confirmDialog');
    if (dialog) {
        dialog.classList.add('active');
    }
}

function closeConfirmDialog() {
    const dialog = document.getElementById('confirmDialog');
    if (dialog) {
        dialog.classList.remove('active');
    }
}

// 妥当性判定ロジック
function calculateJudgment(actual, predicted) {
    const diff = actual - predicted;
    const absDiff = Math.abs(diff);

    // UI要素取得
    const area = document.getElementById('judgmentArea');
    const badge = document.getElementById('judgmentBadge');
    const desc = document.getElementById('judgmentDesc');
    const actualDisplay = document.getElementById('displayActualRent');

    // 表示リセット
    area.style.display = 'block';
    badge.className = 'judgment-badge';

    // 実家賃表示
    actualDisplay.textContent = actual.toLocaleString('ja-JP');

    // 判定
    if (absDiff <= 4000) {
        // 妥当 (±4000円以内)
        badge.textContent = '妥当';
        badge.classList.add('fair');
        desc.textContent = '相場通りの適正価格です';
    } else if (diff < -4000) {
        // 割安 (推定より4000円以上安い)
        badge.textContent = '割安！';
        badge.classList.add('cheap');
        const saving = Math.abs(diff).toLocaleString('ja-JP');
        desc.textContent = `相場より ${saving}円 お得です！`;
    } else {
        // 割高 (推定より4000円以上高い)
        badge.textContent = '割高...';
        badge.classList.add('expensive');
        const over = diff.toLocaleString('ja-JP');
        desc.textContent = `相場より ${over}円 高めの家賃です`;
    }
}

// 2点間の距離を計算 (Haversine formula)
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // 地球の半径 (km)
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// ========================================
// ホーム画面 & 実家賃入力
// ========================================

// グローバルクリーンアップ関数
let _rentDialogCleanup = null;

function showRentInputDialog() {
    // 前回のクリーンアップ
    if (_rentDialogCleanup) {
        _rentDialogCleanup();
        _rentDialogCleanup = null;
    }

    const dialog = document.getElementById('rentInputDialog');
    if (!dialog) return;

    const dialogContent = dialog.querySelector('.dialog-content');

    dialog.classList.add('active');

    // ★ VisualViewport APIでスクロール補正（iOS Safari対策の核心）
    // iOSはキーボード表示時にページをオフセットする
    // そのオフセット量を検出してダイアログを逆方向に移動させる

    const updateDialogPosition = () => {
        if (!window.visualViewport) return;

        const vv = window.visualViewport;
        // offsetTop: ビューポートがどれだけスクロールされたか
        // height: 現在のビューポートの高さ（キーボード分縮小）

        // ダイアログを可視ビューポートの中央に配置
        const dialogHeight = dialogContent.offsetHeight;
        const visibleCenter = vv.offsetTop + (vv.height / 2);
        const dialogTop = visibleCenter - (dialogHeight / 2);

        // ダイアログが画面外に出ないよう制限
        const minTop = vv.offsetTop + 20; // 上部20pxのマージン
        const maxTop = vv.offsetTop + vv.height - dialogHeight - 20; // 下部20pxのマージン
        const finalTop = Math.max(minTop, Math.min(dialogTop, maxTop));

        // position: fixed のダイアログに直接top位置を設定
        dialogContent.style.top = `${finalTop}px`;
        dialogContent.style.transform = 'translateX(-50%)'; // 水平中央のみ
    };

    // イベントリスナー登録（resize と scroll 両方）
    // ★ 初期表示時はCSSのデフォルト位置（中央）を使用
    // キーボード表示時のみ位置調整が発動する
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', updateDialogPosition);
        window.visualViewport.addEventListener('scroll', updateDialogPosition);
    }

    // クリーンアップ関数
    _rentDialogCleanup = () => {
        dialog.classList.remove('active');
        dialogContent.style.top = '';
        dialogContent.style.transform = '';
        if (window.visualViewport) {
            window.visualViewport.removeEventListener('resize', updateDialogPosition);
            window.visualViewport.removeEventListener('scroll', updateDialogPosition);
        }
        // bodyの固定を解除
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.overflow = '';
    };
    dialog._cleanup = _rentDialogCleanup;
}

function submitActualRent() {
    const input = document.getElementById('actualRentInput');
    let rawValue = input.value;

    // 全角数字・記号を半角に変換（包括的対応）
    rawValue = rawValue
        .replace(/[０-９]/g, s => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
        .replace(/．/g, '.')
        .replace(/，/g, ',')
        .replace(/[、，]/g, '') // カンマは削除
        .replace(/万円?$/g, '') // 「万」「万円」を削除
        .trim();

    const val = parseFloat(rawValue);

    if (isNaN(val) || val <= 0) {
        alert('正しい家賃を入力してください');
        return;
    }

    // 先にフォームをリセット（変数はクリアされる）
    resetForm(true); // true = skipScreenReset

    // その後に実家賃をセット（これで保持される）
    state.actualRent = Math.round(val * 10000);
    console.log('Saved Actual Rent:', state.actualRent);

    // ダイアログを閉じる（グローバルクリーンアップ使用）
    if (_rentDialogCleanup) {
        _rentDialogCleanup();
        _rentDialogCleanup = null;
    }

    // ステップ1へ遷移
    showScreen('step1');
}

// ========================================
// 物件保存・比較機能
// ========================================

const SAVED_PROPERTIES_KEY = 'sapporo_rent_saved_properties';

/**
 * 物件の保存状態をトグルする（保存・解除）
 */
function toggleSaveProperty() {
    // 診断結果がない場合は実行しない
    const resultVal = document.getElementById('resultValue').textContent;
    if (resultVal === '---') return;

    // 現在の状態（指紋）を作成
    const currentFingerprint = {
        ward: state.ward || '未指定',
        area: state.area,
        actualRent: state.actualRent
    };

    let saved = getSavedProperties();

    // 既に保存済みかチェック
    const existingIndex = saved.findIndex(p =>
        p.details.ward === currentFingerprint.ward &&
        p.details.area === currentFingerprint.area &&
        p.actualRent === currentFingerprint.actualRent
    );

    if (existingIndex > -1) {
        // 解除
        saved.splice(existingIndex, 1);
        localStorage.setItem(SAVED_PROPERTIES_KEY, JSON.stringify(saved));
        updateSaveButtonUI(false);
        showMessage('保存を解除しました', false);
        if (document.getElementById('saved-list-overlay').classList.contains('active')) {
            renderSavedList();
        }
    } else {
        // 保存確認（詳細入力ダイアログ表示）
        if (saved.length >= 50) { // 50件に拡張
            showMessage('保存できるのは最大50件までです。\n不要な物件を削除してください。', true);
            return;
        }
        showSaveDetailsDialog(); // 詳細入力ダイアログを表示
    }
}

/**
 * 詳細（名称・URL）付きで保存を実行（新規保存・更新兼用）
 */
function confirmSaveWithDetails() {
    const name = document.getElementById('savePropertyName').value.trim();
    const url = document.getElementById('savePropertyUrl').value.trim();
    const editingId = document.getElementById('editingPropertyId').value;

    if (editingId) {
        // 更新処理
        updatePropertyDetails(parseInt(editingId), name, url);
    } else {
        // 新規保存処理
        executeSaveAction(name, url);
    }
    closeSaveDetailsDialog();
}

/**
 * 既存物件の詳細を更新
 */
function updatePropertyDetails(id, name, url) {
    let saved = getSavedProperties();
    const index = saved.findIndex(p => p.id === id);
    if (index > -1) {
        saved[index].title = name;
        saved[index].linkUrl = url;
        localStorage.setItem(SAVED_PROPERTIES_KEY, JSON.stringify(saved));
        renderSavedList();
        showMessage('物件情報を更新しました', false);
    }
}

/**
 * 物件の編集を開始
 */
function editProperty(id) {
    const saved = getSavedProperties();
    const property = saved.find(p => p.id === id);
    if (!property) return;

    // ダイアログを編集モードに設定
    document.getElementById('saveDetailsTitle').textContent = '物件情報を編集';
    document.getElementById('saveDetailsDesc').textContent = '記録済みの名称やURLを<br>書き換えることができます。';
    document.getElementById('savePropertyName').value = property.title || '';
    document.getElementById('savePropertyUrl').value = property.linkUrl || '';
    document.getElementById('editingPropertyId').value = id;

    document.getElementById('saveDetailsDialog').classList.add('active');
}

/**
 * 新規保存ダイアログを表示（初期化）
 */
function showSaveDetailsDialog() {
    const dialog = document.getElementById('saveDetailsDialog');
    if (dialog) {
        document.getElementById('saveDetailsTitle').textContent = '物件情報を記録';
        document.getElementById('saveDetailsDesc').textContent = '保存する物件の名称や<br>URLを任意で入力できます。';
        document.getElementById('savePropertyName').value = '';
        document.getElementById('savePropertyUrl').value = '';
        document.getElementById('editingPropertyId').value = ''; // IDクリア
        dialog.classList.add('active');
    }
}

/**
 * 詳細入力ダイアログを閉じる
 */
function closeSaveDetailsDialog() {
    const dialog = document.getElementById('saveDetailsDialog');
    if (dialog) {
        dialog.classList.remove('active');
    }
}

/**
 * 実際の保存処理
 */
function executeSaveAction(name = '', url = '') {
    let saved = getSavedProperties();
    const resultVal = document.getElementById('resultValue').textContent;

    const propertyData = {
        id: Date.now(),
        date: new Date().toLocaleDateString('ja-JP'),
        ward: state.ward || '未指定',
        layout: state.layout || '未指定',
        area: state.area,
        actualRent: state.actualRent,
        estimatedRent: parseInt(resultVal.replace(/,/g, '')),
        judgment: document.getElementById('judgmentBadge').textContent,
        title: name, // 物件名
        linkUrl: url, // 物件URL
        details: { ...state }
    };

    saved.unshift(propertyData);
    localStorage.setItem(SAVED_PROPERTIES_KEY, JSON.stringify(saved));
    updateSaveButtonUI(true);
    showMessage('物件を保存しました', false);

    if (document.getElementById('saved-list-overlay').classList.contains('active')) {
        renderSavedList();
    }
}

/**
 * 保存ボタンのUI（テキスト・スタイル）を更新
 */
function updateSaveButtonUI(isSaved) {
    const btn = document.getElementById('savePropertyBtn');
    const textEl = document.getElementById('saveBtnText');

    if (btn && textEl) {
        if (isSaved) {
            btn.classList.add('is-saved');
            textEl.textContent = '保存済み（解除する）';
        } else {
            btn.classList.remove('is-saved');
            textEl.textContent = 'この物件を保存する';
        }
    }
}

/**
 * 診断結果表示時に保存状態をチェックしてUIを初期化
 */
function initSaveButtonState() {
    let saved = getSavedProperties();
    const isSaved = saved.some(p =>
        p.details.ward === state.ward &&
        p.details.area === state.area &&
        p.actualRent === state.actualRent
    );
    updateSaveButtonUI(isSaved);
}

/**
 * 保存済み物件の一覧を取得
 */
function getSavedProperties() {
    const data = localStorage.getItem(SAVED_PROPERTIES_KEY);
    return data ? JSON.parse(data) : [];
}

/**
 * 特定の物件を削除（カスタムダイアログ連動）
 */
function deleteProperty(id) {
    const dialog = document.getElementById('deleteConfirmDialog');
    const confirmBtn = document.getElementById('confirmDeleteBtn');

    if (!dialog || !confirmBtn) return;

    // 前のリスナーを削除するためにクローンを作成
    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

    // 削除実行イベント
    newConfirmBtn.onclick = () => {
        let saved = getSavedProperties();
        saved = saved.filter(p => p.id !== id);
        localStorage.setItem(SAVED_PROPERTIES_KEY, JSON.stringify(saved));
        renderSavedList();

        // 結果画面のボタン更新
        if (state.currentScreen === 'result') {
            initSaveButtonState();
        }

        closeDeleteConfirmDialog();
    };

    // ダイアログを表示
    dialog.classList.add('active');
}

/**
 * 削除確認ダイアログを閉じる
 */
function closeDeleteConfirmDialog() {
    const dialog = document.getElementById('deleteConfirmDialog');
    if (dialog) {
        dialog.classList.remove('active');
    }
}

/**
 * 保存済みリストの状態（ソート・フィルタ）
 */
let listState = {
    sort: 'date-desc',
    ward: 'all',
    layout: 'all',
    judgment: 'all'
};

/**
 * リストの状態を更新して再描画
 */
function updateListState(newState) {
    listState = { ...listState, ...newState };
    renderSavedList();
}

/**
 * フィルターパネルの表示切替
 */
function toggleFilterPanel() {
    const panel = document.getElementById('filterPanel');
    const btn = document.querySelector('.filter-toggle-btn');
    if (panel) {
        panel.classList.toggle('active');
        btn.classList.toggle('active');
    }
}

/**
 * フィルターをリセット
 */
function resetFilters() {
    listState.ward = 'all';
    listState.layout = 'all';
    listState.judgment = 'all';

    // UI側の選択も戻す
    document.getElementById('filterWard').value = 'all';
    document.getElementById('filterLayout').value = 'all';
    document.getElementById('filterJudgment').value = 'all';

    renderSavedList();
}

/**
 * 保存済み物件を表示
 */
function showSavedList() {
    renderSavedList();
    const overlay = document.getElementById('saved-list-overlay');
    if (overlay) {
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden'; // 背景スクロール禁止
        initBottomSheetGestures(); // ジェスチャー初期化
    }
}

/**
 * 保存済み物件を閉じる
 */
function closeSavedList() {
    const overlay = document.getElementById('saved-list-overlay');
    if (overlay) {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }
}

/**
 * ボトムシートのスワイプジェスチャーを初期化
 */
function initBottomSheetGestures() {
    const sheet = document.getElementById('saved-list-sheet');
    const handle = document.getElementById('sheetHandle');
    if (!sheet || !handle) return;

    let startY = 0;
    let currentY = 0;

    const onTouchStart = (e) => {
        startY = e.touches[0].clientY;
        sheet.style.transition = 'none';
    };

    const onTouchMove = (e) => {
        currentY = e.touches[0].clientY;
        const deltaY = currentY - startY;
        if (deltaY > 0) {
            sheet.style.transform = `translateY(${deltaY}px)`;
        }
    };

    const onTouchEnd = () => {
        sheet.style.transition = 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
        const deltaY = currentY - startY;
        if (deltaY > 100) {
            closeSavedList();
        }
        sheet.style.transform = '';
        startY = 0;
        currentY = 0;
    };

    handle.addEventListener('touchstart', onTouchStart, { passive: true });
    handle.addEventListener('touchmove', onTouchMove, { passive: true });
    handle.addEventListener('touchend', onTouchEnd);
}

/**
 * 保存済みリストをDOMに描画
 */
function renderSavedList() {
    const container = document.getElementById('savedListContent');
    const rawSaved = getSavedProperties();

    if (rawSaved.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔖</div>
                <p>保存された物件はありません</p>
                <p style="font-size: 0.8rem; margin-top: 10px;">診断結果画面から保存できます</p>
            </div>
        `;
        return;
    }

    // フィルタリング
    let filtered = rawSaved.filter(p => {
        const wardMatch = listState.ward === 'all' || p.ward === listState.ward;
        const layoutMatch = listState.layout === 'all' || p.layout === listState.layout;
        const judgmentMatch = listState.judgment === 'all' || (p.judgment && p.judgment.includes(listState.judgment));
        return wardMatch && layoutMatch && judgmentMatch;
    });

    // ソート
    filtered.sort((a, b) => {
        const diffA = a.actualRent - a.estimatedRent;
        const diffB = b.actualRent - b.estimatedRent;

        switch (listState.sort) {
            case 'rent-asc': return a.actualRent - b.actualRent;
            case 'rent-desc': return b.actualRent - a.actualRent;
            case 'diff-asc': return diffA - diffB; // お得順
            case 'diff-desc': return diffB - diffA; // 高め順
            case 'date-desc':
            default:
                return b.id - a.id; // 新しい順
        }
    });

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>条件に一致する物件は見つかりませんでした</p>
            </div>
        `;
        return;
    }

    let html = '<div class="saved-items-container">';
    filtered.forEach(p => {
        const diff = p.actualRent - p.estimatedRent;
        let diffText = '';
        let diffClass = '';
        let judgmentClass = '';
        let cardClass = '';
        let judgmentText = (p.judgment || '---').replace(/[…！!.]/g, '');

        if (judgmentText.includes('妥当')) {
            judgmentClass = 'judg-appropriated';
            cardClass = 'card-appropriated';
            diffClass = 'diff-appropriated'; // 水色
            diffText = diff === 0 ? '差額なし' : (diff > 0 ? `${diff.toLocaleString()}円 高め` : `${Math.abs(diff).toLocaleString()}円 お得`);
        } else if (judgmentText.includes('割高')) {
            judgmentClass = 'judg-overpriced';
            cardClass = 'card-overpriced';
            diffClass = 'diff-overpriced'; // 赤
            diffText = `${diff.toLocaleString()}円 高め`;
        } else if (judgmentText.includes('割安')) {
            judgmentClass = 'judg-underpriced';
            cardClass = 'card-underpriced';
            diffClass = 'diff-underpriced'; // 黄緑
            diffText = `${Math.abs(diff).toLocaleString()}円 お得`;
        }

        html += `
            <div class="property-card ${cardClass}">
                <div class="card-actions">
                    <button class="card-action-btn edit" onclick="editProperty(${p.id})">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button class="card-action-btn delete" onclick="deleteProperty(${p.id})">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                <div class="property-date">${p.date} の診断</div>
                ${p.title ? `<div class="property-title">${p.title}</div>` : ''}
                <div class="property-main-info">
                    <div class="property-tag">${p.ward} / ${p.layout}</div>
                    <div class="property-rent">${(p.actualRent || 0).toLocaleString()}<span style="font-size: 0.8rem; font-weight: 500;">円</span></div>
                </div>
                <div class="rent-comparison-row">
                    <div class="comparison-item">
                        <span class="comp-label">適正家賃</span>
                        <span class="comp-value">${(p.estimatedRent || 0).toLocaleString()}円</span>
                    </div>
                    <div class="comparison-item">
                        <span class="comp-label">判定</span>
                        <span class="comp-value ${judgmentClass}">${judgmentText}</span>
                    </div>
                    <div class="comparison-item">
                        <span class="comp-label">差額</span>
                        <span class="comp-value ${diffClass}">${diffText}</span>
                    </div>
                </div>
                ${p.linkUrl ? `
                <a href="${p.linkUrl}" target="_blank" class="property-link-btn">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                        <polyline points="15 3 21 3 21 9"></polyline>
                        <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                    物件ページを見る
                </a>` : ''}
            </div>
        `;
    });
    html += '</div>';
    container.innerHTML = html;
}

// ========================================
// ユーティリティ
// ========================================

function toRad(deg) {
    return deg * (Math.PI / 180);
}

// ========================================
// グローバル公開 (HTML onclick対応)
// ========================================
window.showRentInputDialog = showRentInputDialog;
window.submitActualRent = submitActualRent;
window.toggleSaveProperty = toggleSaveProperty;
window.deleteProperty = deleteProperty;
window.showSavedList = showSavedList;
window.closeSavedList = closeSavedList;
window.updateListState = updateListState;
window.toggleFilterPanel = toggleFilterPanel;
window.resetFilters = resetFilters;
window.initSaveButtonState = initSaveButtonState;
window.editProperty = editProperty; // 追加

// goToStep, restartApp, adjustValue も公開する必要がある
if (typeof goToStep !== 'undefined') window.goToStep = goToStep;
if (typeof restartApp !== 'undefined') window.restartApp = restartApp;
if (typeof adjustValue !== 'undefined') window.adjustValue = adjustValue;
if (typeof resetForm !== 'undefined') window.resetForm = resetForm;
if (typeof showScreen !== 'undefined') window.showScreen = showScreen;
if (typeof closeDialog !== 'undefined') window.closeDialog = closeDialog;
if (typeof confirmBackToHome !== 'undefined') window.confirmBackToHome = confirmBackToHome;
if (typeof closeConfirmDialog !== 'undefined') window.closeConfirmDialog = closeConfirmDialog;
if (typeof closeDeleteConfirmDialog !== 'undefined') window.closeDeleteConfirmDialog = closeDeleteConfirmDialog;
if (typeof closeSaveDetailsDialog !== 'undefined') window.closeSaveDetailsDialog = closeSaveDetailsDialog; // 追加
if (typeof confirmSaveWithDetails !== 'undefined') window.confirmSaveWithDetails = confirmSaveWithDetails; // 追加
if (typeof submitForm !== 'undefined') window.submitForm = submitForm;
