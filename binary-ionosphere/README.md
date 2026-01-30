# 札幌市 賃料推定アプリ (Sapporo Rent AI)

札幌市の不動産データに基づき、AIが適正賃料を推定するウェブアプリケーションです。
モダンで直感的なUIを提供し、誰でも簡単に家賃相場を把握できます。

## 特徴
- **AIによる高精度推定**: 機械学習モデルを利用した賃料予測。
- **直感的なUI**: モバイルフレンドリーで洗練されたデザイン。
- **便利な保存機能**: 推定した物件情報をブラウザに保存し、後から編集可能。
- **住所からの自動計算**: 住所を入力するだけで札幌駅からの距離を自動算出。

## 技術スタック
- **Frontend**: HTML5, CSS3 (Vanilla), JavaScript (ES6+)
- **Font**: Montserrat, Noto Sans JP
- **API**: Rent Predict API (External)
- **Maps**: Google Maps Platform (Distance Matrix API)

## 開発者向け
ローカルで実行する場合は、単に `index.html` をブラウザで開くか、ローカルサーバーを起動してください。

```bash
# 例: npx を使用してサーバーを起動
npx serve .
```

## ライセンス
MIT License
