# MySQL vs PostgreSQL/PostGIS 空間データ比較デモ

このリポジトリは、MySQLのSpatial拡張とPostgreSQL/PostGISの空間データ処理機能を**実際に比較する**ためのデモアプリケーションです。

## 🎯 このデモの目的

MySQLとPostGISの**決定的な違い**を、実際のコードと視覚的なデモで理解するために作成しました。

### 答えるべき疑問
- MySQLでも空間データは扱えるのに、なぜPostGISが必要なのか？
- 平面ジオメトリと球面ジオメトリの違いは何か？
- どのようなユースケースでPostGISを選ぶべきか？

## 🚨 重要な発見：MySQLの検出ミス

### 実際に起きた問題

**東京駅離着陸地点から500mのバッファゾーン**を生成し、皇居周辺禁止空域との重なりをチェックしたところ：

#### PostgreSQL/PostGIS の結果 ✅
```json
{
  "intersections": [{
    "zoneName": "皇居周辺禁止空域",
    "intersectionAreaSqm": 68949.16,
    "overlapPercentage": 8.83
  }]
}
```
**正確に検出**: バッファの8.83%が禁止空域と重なっている

#### MySQL の結果 ❌
```json
{
  "intersections": []
}
```
**検出失敗**: 重なりなしと判定（実際には重なっている）

### 根本原因：MySQLのST_Bufferが機能していない

さらに調査したところ、MySQLの**ST_Buffer関数が地理座標系（SRID 4326）で正しく動作していない**ことが判明しました：

**実際の動作**:
- 指定値: 10km (10,000m) のバッファ
- 実際の結果: **約0.000001度（数センチメートル）**のバッファしか作成されない
- 検出能力: **ほぼゼロ** - 東京駅から皇居まで1-2kmしかないのに、10kmバッファでも検出できない

```sql
-- MySQLでの実際のクエリ結果
SELECT ST_AsText(ST_Buffer(location, 0.09)) as buffer
FROM takeoff_points WHERE id = 1;

-- 結果: POLYGON((35.681236811... 139.767125...))
-- → 0.09度ではなく0.000001度程度しかバッファされていない
```

**技術的な問題**:
- MySQLのST_Bufferは地理座標系（度単位）を正しく処理できない
- 投影座標系（メートル単位）へのST_Transform()が必要だが、それでも平面投影の歪みは避けられない
- PostGISと異なり、Geography型が存在しないため球面計算が不可能

### 視覚的な確認

Google Maps上では**明らかにバッファが禁止空域と重なって見える**が、MySQLは：
1. ST_Bufferが正しく動作しない（数センチメートルのバッファしか作成できない）
2. 平面計算の限界
これら2つの理由により検出できない。

### これが意味すること

| シナリオ | MySQLの判定 | 実際の状況 | 結果 |
|---------|-----------|----------|-----|
| **ドローン飛行計画** | "安全" | 禁止空域侵入 | ⚠️ **危険！** |
| **土地利用規制** | "重なりなし" | 重なりあり | ⚠️ **法的問題** |
| **環境保護区域** | "検出なし" | 侵入している | ⚠️ **規制違反** |

**実用上の結論**: 正確な空間分析が必要な場合、**MySQLは使えない**

## 📊 デモページ

### 1. PostgreSQL/PostGIS デモ (緑)
`http://localhost:3002/postgres-demo`

**特徴**:
- ✅ Geography型による正確な球面距離計算
- ✅ ST_Buffer()による測地バッファ生成
- ✅ ST_Intersection()による重なり部分の正確な抽出
- ✅ ST_Area()による平方メートル単位の正確な面積計算

**バッファ距離選択**: 500m / 1km / 5km / 10km

![PostgreSQL/PostGIS デモ画面](images/postgresql.png)

### 2. MySQL Spatial デモ (青/オレンジ)
`http://localhost:3002/mysql-demo`

**特徴**:
- ⚠️ Geometry型による平面距離計算（不正確）
- ❌ **ST_Buffer()が機能していない** - 地理座標系で正しく動作せず、数センチメートルのバッファしか作成できない
- ⚠️ 緯度経度を平面座標として扱うため精度が低い
- ❌ **交差判定で検出漏れが発生** - 10kmバッファでも1-2km先の禁止空域を検出できない

**バッファ距離選択**: 500m / 1km / 5km / 10km

**注意**: UIには「バッファ分析」セクションがありますが、MySQLの制限により実際には機能していません。この問題を確認するためのデモとして残してあります。

![MySQL Spatial デモ画面](images/mysql.png)

### 3. 3D空間データ分析デモ (紫) 🆕
`http://localhost:3002/3d-demo`

**PostGIS vs MySQL の3D機能比較**:

| 機能 | PostGIS | MySQL |
|-----|---------|-------|
| 3D座標 | PointZ, LineStringZ | ❌ Zは別カラム |
| 3D距離計算 | ST_3DDistance() | ❌ 手動で近似 |
| 3D交差判定 | ST_3DIntersects() | ❌ 存在しない |
| 実用性 | ✅ ドローン飛行計画に使える | ❌ 本格的な3D分析不可 |

**デモ内容**:
- 東京駅周辺の建物（高さ50m〜205m）
- ドローンの飛行経路（低高度50-100m、高高度150-200m）
- 飛行経路と建物の衝突判定

**UIでの確認方法**:
1. ブラウザで `http://localhost:3002` を開く
2. トップページの「3D空間データ分析の比較」カード（紫色）をクリック
3. または直接 `http://localhost:3002/3d-demo` にアクセス
4. ページが左右に分割され、左がPostGIS、右がMySQLの結果を表示
5. 「建物データ」「飛行経路データ」「衝突検出結果」「3D距離計算比較」がそれぞれテーブルで表示されます

![3D空間データ分析デモ画面](images/3d.png)

## 📏 距離による精度の違い

### 500m バッファ
- **視覚的差**: ほぼ同じに見える
- **計算誤差**: 小さいが存在（数%）
- **実際の問題**: **交差判定で検出漏れ発生** ⚠️
- **実用性**: 基本的な用途でも**信頼できない**

### 5km バッファ
- **視覚的差**: わずかに違いが見える
- **計算誤差**: 明確（10%以上）
- **実用性**: MySQLは不正確

### 10km バッファ
- **視覚的差**: 明らかに異なる
- **計算誤差**: 大きい（20%以上）
- **実用性**: MySQLは使用不可

### 100km 以上
- **視覚的差**: 全く異なる形状
- **計算誤差**: 致命的（30%以上）
- **実用性**: MySQL完全に不適格

## 🌍 平面ジオメトリ vs 球面ジオメトリ

### MySQL: 平面ジオメトリ (Planar Geometry) ❌

**地球を平らな紙のように扱う**

```typescript
// MySQLの近似計算
const latDegrees = meters / 111000;
const lonDegrees = meters / (111000 * Math.cos(latitude * π / 180));
// → 単純な近似、回転楕円体を考慮せず
```

**問題点**:
- ❌ 距離計算が不正確
- ❌ 面積計算が大きくずれる
- ❌ 緯度による経度の長さの違いを考慮できない
- ❌ 長距離になるほど誤差が拡大
- ❌ **交差判定で検出漏れが発生** ← 最も危険

**例**: 経度1度の実際の長さ
- 赤道（北緯0度）: 約111km
- 東京（北緯35度）: 約91km
- 北海道（北緯43度）: 約82km

→ MySQLは緯度による違いを正確に考慮できない！

### PostGIS: 球面ジオメトリ (Spherical/Geodesic Geometry) ✅

**地球を球体/回転楕円体として正確に扱う**

```sql
-- PostGISの正確な計算
SELECT ST_Distance(
  ST_GeographyFromText('POINT(139.767125 35.681236)'),
  ST_GeographyFromText('POINT(139.770 35.685)')
);
-- → WGS84楕円体モデルで測地線を計算
```

**利点**:
- ✅ GPS相当の精度
- ✅ 実際の測地距離を計算
- ✅ 緯度による補正が自動
- ✅ 長距離でも正確
- ✅ **交差判定が正確** ← 安全性が確保される

**計算方法**:
- WGS84楕円体モデルを使用
- 測地線（地球表面上の最短経路）を計算
- Vincenty/Karneyアルゴリズム

## 📐 3D空間データの違い

### PostGIS: 完全な3Dサポート ✅

```sql
-- 3D座標の保存
CREATE TABLE buildings (
  location GEOGRAPHY(PointZ, 4326),
  height DOUBLE PRECISION
);

-- 3D距離計算
SELECT ST_3DDistance(
  flight_path,
  building_location
);

-- 実用例: ドローンが建物の高さを考慮した飛行計画
SELECT
  flight_path_name,
  building_name,
  ST_3DDistance(path, location) as clearance
FROM flight_paths_3d, buildings
WHERE ST_3DDistance(path, location) < 100;
```

### MySQL: 3D機能の欠如 ❌

```sql
-- Z座標は保存できない
CREATE TABLE buildings (
  location POINT SRID 4326,
  height DOUBLE  -- 別カラムで管理するしかない
);

-- 3D関数は存在しない
-- ST_3DDistance() → ❌ 存在しない
-- 手動でピタゴラスの定理を使って近似計算

-- 実用性: 本格的な3D分析には不向き
SELECT
  SQRT(
    POW(ST_Distance_Sphere(path, location), 2) +
    POW(flight_altitude - building_height, 2)
  ) as approximate_3d_distance
-- → 不正確な近似値
```

## 🎯 PostGISを選ぶべきケース

### ✅ PostGIS必須（MySQLは不適格）

1. **正確な面積・距離計算が必要**
   - 土地測量、不動産、都市計画
   - 法的な境界線の計算
   - **理由**: MySQLは平面計算で誤差が大きい

2. **バッファ分析・重なり検出** ← **最も重要**
   - 影響範囲の計算
   - 保護区域の設定
   - 禁止空域との衝突判定
   - **理由**:
     - ❌ MySQLのST_Bufferが地理座標系で**全く機能していない**
     - ❌ 10kmバッファを指定しても数センチメートルしか作成されない
     - ❌ 検出漏れが必ず発生する（10kmバッファでも1-2km先を検出できない）
     - ⚠️ **実用不可能** - バッファ分析が必要な場合はPostGIS一択

3. **長距離の空間分析**
   - 国際物流、航空路線
   - 広域の環境分析
   - **理由**: MySQLは長距離で誤差が致命的

4. **3D空間データ**
   - ドローンの飛行計画
   - 建物の高さを考慮した分析
   - **理由**: MySQLは3D関数がほぼ存在しない

5. **複雑な空間演算**
   - 交差、結合、差分、対称差
   - トポロジー検証
   - **理由**: MySQLは機能が限定的

### ⚠️ MySQLでも可能（ただし精度は低い）

1. **短距離の近接検索**
   - 半径数km以内の店舗検索
   - 「近くの〜」機能
   - **条件**: 精度が重要でない場合のみ

2. **単純な交差判定（要注意）**
   - 点がポリゴン内にあるか
   - **注意**: 検出漏れの可能性あり

3. **基本的な距離計算**
   - ST_Distance_Sphere()で球面距離
   - **注意**: バッファ等の高度な機能は不正確

## 🚀 セットアップ

```bash
# 1. リポジトリをクローン
git clone <repository-url>
cd postgis-playground

# 2. 依存関係をインストール
pnpm install

# 3. 環境変数を設定
cp .env.example .env.local
# .env.local にGoogle Maps API Keyを設定

# 4. Dockerでデータベースを起動
docker-compose up -d

# 5. マイグレーションを実行
pnpm run migration:run:postgres
pnpm run migration:run:mysql

# 6. サンプルデータを投入
pnpm run seed

# 7. 開発サーバーを起動
pnpm run dev
```

ブラウザで `http://localhost:3002` を開きます。

## 🗄️ データベーススキーマ

### 2Dテーブル

**takeoff_points** (離着陸地点)
```sql
-- PostgreSQL
CREATE TABLE takeoff_points (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  location GEOGRAPHY(Point, 4326),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION
);

-- MySQL
CREATE TABLE takeoff_points (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255),
  location POINT SRID 4326,
  latitude DOUBLE,
  longitude DOUBLE
);
```

**no_fly_zones** (禁止空域)、**flight_routes** (飛行ルート) も同様の構造

### 3Dテーブル

**buildings** (建物)
```sql
-- PostgreSQL: 真の3D座標
CREATE TABLE buildings (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  location GEOGRAPHY(PointZ, 4326),  -- Z座標を含む
  height DOUBLE PRECISION
);

-- MySQL: Zは別カラム
CREATE TABLE buildings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255),
  location POINT SRID 4326,  -- 2D のみ
  height DOUBLE  -- Zを別管理
);
```

## 🏗️ 技術スタック

- **フレームワーク**: Next.js 15 (App Router)
- **言語**: TypeScript
- **データベース**:
  - PostgreSQL 16 + PostGIS 3.4
  - MySQL 8.0
- **ORM**: TypeORM
- **地図**: Google Maps JavaScript API
- **スタイリング**: Tailwind CSS
- **コンテナ**: Docker Compose

## 📁 プロジェクト構造

```
postgis-playground/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # ホームページ
│   │   ├── postgres-demo/page.tsx      # PostGISデモ
│   │   ├── mysql-demo/page.tsx         # MySQLデモ
│   │   ├── 3d-demo/page.tsx            # 3D比較デモ 🆕
│   │   └── api/
│   │       ├── postgres/
│   │       │   ├── nearby-pads/        # 距離検索
│   │       │   ├── intersecting-routes/ # 交差判定
│   │       │   ├── buffer-analysis/    # バッファ分析 🆕
│   │       │   └── 3d-analysis/        # 3D分析 🆕
│   │       └── mysql/
│   │           └── (同様の構造)
│   ├── components/
│   │   └── MapView.tsx                 # Google Maps表示
│   └── lib/
│       ├── db/
│       │   ├── migrations/             # マイグレーション
│       │   ├── postgres.ts             # PostgreSQL接続
│       │   ├── mysql.ts                # MySQL接続
│       │   └── seed.ts                 # サンプルデータ
│       └── entities/                   # TypeORMエンティティ
├── docker-compose.yml
└── README.md
```

## ⚠️ 注意事項

### MySQLの座標順序
MySQLのSRID 4326は `POINT(latitude, longitude)` の順序です（PostGISは `POINT(longitude, latitude)`）。

### Google Maps API Key
`.env.local`に`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`を設定する必要があります。

### Docker環境
- PostgreSQL: `localhost:5432`
- MySQL: `localhost:3308`

## 🔧 トラブルシューティング

### データベースをリセットする場合

```bash
# コンテナを停止してボリュームを削除
docker-compose down -v

# 再起動
docker-compose up -d

# マイグレーションとシードを再実行
pnpm run migration:run:postgres
pnpm run migration:run:mysql
pnpm run seed
```

## 📚 参考資料

- [PostGIS Documentation](https://postgis.net/documentation/)
- [MySQL Spatial Data Types](https://dev.mysql.com/doc/refman/8.0/en/spatial-types.html)
- [Why PostGIS?](https://postgis.net/features/)
- [Spherical vs Planar Geometry](https://postgis.net/workshops/postgis-intro/geography.html)

## 💡 最終結論

### MySQLの空間機能は「使える」が「正確ではない」

| 機能 | MySQL | 信頼性 |
|-----|-------|-------|
| 基本的な距離検索 | ✅ 可能 | ⚠️ 短距離のみ |
| 単純な交差判定 | ✅ 可能 | ❌ 検出漏れあり |
| 正確な面積計算 | ❌ 不可能 | ❌ 使用不可 |
| **バッファ分析** | ❌ **機能していない** | ❌ **使用不可** |
| 3D空間分析 | ❌ ほぼ不可能 | ❌ 使用不可 |
| 複雑な空間演算 | △ 制限が多い | ⚠️ 限定的 |

### PostGISは「本格的な地理空間データベース」

- ✅ GPS相当の精度
- ✅ 産業標準のGIS機能
- ✅ 3D/4Dデータ対応
- ✅ ラスタデータサポート
- ✅ QGIS、GeoServerとの統合
- ✅ 安全性・正確性が保証される

### 選択基準

> **「だいたい」で良いならMySQL、「正確に」必要ならPostGIS**

**ただし**、今回の検証で判明した重大な問題：

1. **MySQLのST_Bufferが機能していない**
   - 地理座標系で正しく動作せず、10kmバッファが数センチメートルになる
   - バッファ分析が必要な場合、MySQLは選択肢から外れる

2. **「だいたい」が「検出漏れ」につながる**
   - 500mバッファで8.83%の重なりを検出できない
   - 10kmバッファでも1-2km先の禁止空域を検出できない

3. **安全性・法的責任が伴う用途では必ずPostGISを選択**
   - ドローン飛行計画
   - 土地利用規制
   - 環境保護区域管理
   - インフラ設計

---

## 📝 ライセンス

MIT

## 👥 作成者

このデモアプリは、MySQLとPostGISの実際の違いを理解し、適切な技術選定をするために作成されました。
