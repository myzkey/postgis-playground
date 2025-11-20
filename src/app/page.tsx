import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <main className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-center">
            MySQL vs PostgreSQL/PostGIS
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-12 text-center">
            位置情報データを扱うための比較デモアプリケーション
          </p>

          <div className="grid md:grid-cols-2 gap-8">
            {/* MySQL Demo Card */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow">
              <h2 className="text-2xl font-bold mb-4 text-blue-600 dark:text-blue-400">
                MySQL Demo
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                MySQL の Spatial 関数を使った位置情報検索のデモです。
              </p>
              <ul className="mb-6 space-y-2 text-sm text-gray-600 dark:text-gray-300">
                <li>• ST_Distance_Sphere による距離計算</li>
                <li>• POINT 型の位置情報データ</li>
                <li>• 近隣の離着陸地点検索</li>
              </ul>
              <Link
                href="/mysql-demo"
                className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                MySQL デモを見る
              </Link>
            </div>

            {/* PostgreSQL Demo Card */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow">
              <h2 className="text-2xl font-bold mb-4 text-green-600 dark:text-green-400">
                PostgreSQL/PostGIS Demo
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                PostGIS 拡張を使った高度な地理空間データ処理のデモです。
              </p>
              <ul className="mb-6 space-y-2 text-sm text-gray-600 dark:text-gray-300">
                <li>• Geography 型での正確な距離計算</li>
                <li>• ST_Intersects による空間解析</li>
                <li>• 禁止空域との交差判定</li>
              </ul>
              <Link
                href="/postgres-demo"
                className="block w-full text-center bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                PostgreSQL デモを見る
              </Link>
            </div>
          </div>

          {/* 3D Demo Card */}
          <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow border-2 border-purple-400 dark:border-purple-600">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                3D空間データ分析の比較
              </h2>
              <span className="px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-xs font-bold rounded-full">
                NEW
              </span>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              建物の高さとドローンの飛行高度を含む3D空間分析で、PostGISとMySQLの決定的な違いを体験できます。
            </p>
            <ul className="mb-6 space-y-2 text-sm text-gray-600 dark:text-gray-300">
              <li>• PostGIS: ST_3DDistance(), PointZ, LineStringZ による真の3D計算</li>
              <li>• MySQL: 3D関数なし、手動計算による近似のみ</li>
              <li>• ドローンと建物の衝突判定</li>
              <li>• 飛行経路の安全性分析</li>
            </ul>
            <Link
              href="/3d-demo"
              className="block w-full text-center bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              3Dデモを見る
            </Link>
          </div>

          <div className="mt-12 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2 text-yellow-800 dark:text-yellow-300">
              サンプルデータについて
            </h3>
            <p className="text-sm text-yellow-700 dark:text-yellow-400">
              東京駅周辺の離着陸地点、皇居を囲む禁止空域、および飛行ルートのサンプルデータが含まれています。
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
