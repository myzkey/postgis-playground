'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Building {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  groundElevation: number;
  height: number;
  topElevation: number;
}

interface FlightPath {
  id: number;
  name: string;
  minAltitude: number;
  maxAltitude: number;
  description: string;
}

interface Collision {
  flightPathName: string;
  buildingName: string;
  buildingHeight: number;
  buildingTopElevation: number;
  horizontalDistance: number;
  altitudeOverlap: boolean;
}

interface Distance3D {
  flightPathName: string;
  buildingName: string;
  distance3D: number;
  distance2D: number;
  difference: number;
  calculationMethod?: string;
}

interface AnalysisResponse {
  success: boolean;
  warning?: string;
  buildings: Building[];
  flightPaths: FlightPath[];
  collisions: Collision[];
  nearMisses?: any[];
  distances3D: Distance3D[];
  postgisFeatures?: string[];
  mysqlLimitations?: string[];
}

export default function ThreeDDemo() {
  const [postgresData, setPostgresData] = useState<AnalysisResponse | null>(null);
  const [mysqlData, setMysqlData] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [postgresRes, mysqlRes] = await Promise.all([
          fetch('/api/postgres/3d-analysis'),
          fetch('/api/mysql/3d-analysis'),
        ]);

        const postgresJson = await postgresRes.json();
        const mysqlJson = await mysqlRes.json();

        setPostgresData(postgresJson);
        setMysqlData(mysqlJson);
      } catch (error) {
        console.error('Error fetching 3D analysis data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-50 to-purple-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-purple-600 dark:text-purple-400">3Dデータを読み込み中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-purple-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link
            href="/"
            className="text-purple-600 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-300"
          >
            ← ホームに戻る
          </Link>
        </div>

        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-2 text-purple-800 dark:text-purple-300">
            3D空間データ分析の比較
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mb-8">
            PostgreSQL/PostGIS vs MySQL の3D空間関数の違いを体験
          </p>

          {/* Comparison Grid */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* PostgreSQL Side */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border-2 border-green-400 dark:border-green-600">
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                  PostgreSQL/PostGIS
                </h2>
                <span className="px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-xs font-bold rounded-full">
                  完全な3Dサポート
                </span>
              </div>

              {postgresData?.success && (
                <>
                  <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 rounded">
                    <p className="text-xs font-semibold text-green-800 dark:text-green-300 mb-2">
                      🌟 PostGISの3D機能
                    </p>
                    <ul className="text-xs text-green-700 dark:text-green-400 space-y-1">
                      {postgresData.postgisFeatures?.map((feature, idx) => (
                        <li key={idx}>• {feature}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-sm mb-2 text-gray-800 dark:text-gray-200">
                        衝突検出結果
                      </h3>
                      {postgresData.collisions && postgresData.collisions.length > 0 ? (
                        <div className="space-y-2">
                          {postgresData.collisions.map((collision, idx) => (
                            <div
                              key={idx}
                              className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded"
                            >
                              <p className="text-sm font-medium text-red-800 dark:text-red-300">
                                ⚠️ {collision.flightPathName}
                              </p>
                              <p className="text-xs text-red-700 dark:text-red-400 mt-1">
                                {collision.buildingName} ({collision.buildingHeight}m) と衝突
                              </p>
                              <p className="text-xs text-red-600 dark:text-red-400">
                                水平距離: {collision.horizontalDistance}m
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-green-600 dark:text-green-400">✓ 衝突なし</p>
                      )}
                    </div>

                    <div>
                      <h3 className="font-semibold text-sm mb-2 text-gray-800 dark:text-gray-200">
                        3D距離計算サンプル
                      </h3>
                      <div className="space-y-2">
                        {postgresData.distances3D?.slice(0, 3).map((dist, idx) => (
                          <div
                            key={idx}
                            className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-xs"
                          >
                            <p className="font-medium text-blue-900 dark:text-blue-300">
                              {dist.flightPathName} → {dist.buildingName}
                            </p>
                            <div className="grid grid-cols-3 gap-2 mt-1 text-blue-700 dark:text-blue-400">
                              <div>
                                <p className="text-[10px] text-gray-600 dark:text-gray-400">2D距離</p>
                                <p className="font-semibold">{dist.distance2D}m</p>
                              </div>
                              <div>
                                <p className="text-[10px] text-gray-600 dark:text-gray-400">3D距離</p>
                                <p className="font-semibold">{dist.distance3D}m</p>
                              </div>
                              <div>
                                <p className="text-[10px] text-gray-600 dark:text-gray-400">差分</p>
                                <p className="font-semibold text-green-600">+{dist.difference}m</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* MySQL Side */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border-2 border-orange-400 dark:border-orange-600">
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                  MySQL Spatial
                </h2>
                <span className="px-3 py-1 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 text-xs font-bold rounded-full">
                  3D機能制限あり
                </span>
              </div>

              {mysqlData?.warning && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded">
                  <p className="text-xs text-red-700 dark:text-red-300">
                    ⚠️ {mysqlData.warning}
                  </p>
                </div>
              )}

              {mysqlData?.success && (
                <>
                  <div className="mb-4 p-3 bg-orange-50 dark:bg-orange-900/20 rounded border border-orange-200 dark:border-orange-800">
                    <p className="text-xs font-semibold text-orange-800 dark:text-orange-300 mb-2">
                      ⚠️ MySQLの制限事項
                    </p>
                    <ul className="text-xs text-orange-700 dark:text-orange-400 space-y-1">
                      {mysqlData.mysqlLimitations?.map((limitation, idx) => (
                        <li key={idx}>• {limitation}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-sm mb-2 text-gray-800 dark:text-gray-200">
                        衝突検出結果
                      </h3>
                      {mysqlData.collisions && mysqlData.collisions.length > 0 ? (
                        <div className="space-y-2">
                          {mysqlData.collisions.map((collision, idx) => (
                            <div
                              key={idx}
                              className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded"
                            >
                              <p className="text-sm font-medium text-red-800 dark:text-red-300">
                                ⚠️ {collision.flightPathName}
                              </p>
                              <p className="text-xs text-red-700 dark:text-red-400 mt-1">
                                {collision.buildingName} ({collision.buildingHeight}m) と衝突
                              </p>
                              <p className="text-xs text-red-600 dark:text-red-400">
                                水平距離: {collision.horizontalDistance}m
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-green-600 dark:text-green-400">✓ 衝突なし</p>
                      )}
                    </div>

                    <div>
                      <h3 className="font-semibold text-sm mb-2 text-gray-800 dark:text-gray-200">
                        3D距離計算サンプル（近似値）
                      </h3>
                      <div className="space-y-2">
                        {mysqlData.distances3D?.slice(0, 3).map((dist, idx) => (
                          <div
                            key={idx}
                            className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded text-xs border border-orange-200"
                          >
                            <p className="font-medium text-orange-900 dark:text-orange-300">
                              {dist.flightPathName} → {dist.buildingName}
                            </p>
                            <div className="grid grid-cols-3 gap-2 mt-1 text-orange-700 dark:text-orange-400">
                              <div>
                                <p className="text-[10px] text-gray-600 dark:text-gray-400">2D距離</p>
                                <p className="font-semibold">{dist.distance2D}m</p>
                              </div>
                              <div>
                                <p className="text-[10px] text-gray-600 dark:text-gray-400">3D距離</p>
                                <p className="font-semibold">{dist.distance3D}m</p>
                              </div>
                              <div>
                                <p className="text-[10px] text-gray-600 dark:text-gray-400">差分</p>
                                <p className="font-semibold text-green-600">+{dist.difference}m</p>
                              </div>
                            </div>
                            {dist.calculationMethod && (
                              <p className="text-[10px] text-orange-600 dark:text-orange-400 mt-1">
                                {dist.calculationMethod}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Buildings Table */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
              建物データ（3D座標）
            </h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                      建物名
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                      地上高度
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                      建物高さ
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                      最高点高度
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {postgresData?.buildings.map((building) => (
                    <tr key={building.id}>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">
                        {building.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">
                        {building.groundElevation}m
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-purple-600 dark:text-purple-400">
                        {building.height}m
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-blue-600 dark:text-blue-400">
                        {building.topElevation}m
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Flight Paths Table */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
              飛行経路データ（3D座標）
            </h2>
            <div className="space-y-3">
              {postgresData?.flightPaths.map((path) => (
                <div
                  key={path.id}
                  className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded"
                >
                  <p className="font-semibold text-blue-900 dark:text-blue-300">{path.name}</p>
                  <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">{path.description}</p>
                  <div className="flex gap-4 mt-2 text-xs">
                    <span className="text-gray-600 dark:text-gray-400">
                      最低高度: <span className="font-semibold">{path.minAltitude}m</span>
                    </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      最高高度: <span className="font-semibold">{path.maxAltitude}m</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-3 text-purple-800 dark:text-purple-300">
              💡 3D空間分析における PostGIS の優位性
            </h3>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold text-purple-900 dark:text-purple-300 mb-2">
                  PostgreSQL/PostGIS
                </p>
                <ul className="space-y-1 text-purple-700 dark:text-purple-400">
                  <li>✓ ネイティブな3D座標サポート (PointZ, LineStringZ)</li>
                  <li>✓ ST_3DDistance() による真の3D距離計算</li>
                  <li>✓ ST_3DIntersects() による3D衝突判定</li>
                  <li>✓ 高精度な3D空間演算</li>
                  <li>✓ ドローン、航空機の飛行経路分析に最適</li>
                </ul>
              </div>
              <div>
                <p className="font-semibold text-orange-900 dark:text-orange-300 mb-2">
                  MySQL Spatial
                </p>
                <ul className="space-y-1 text-orange-700 dark:text-orange-400">
                  <li>✗ 3D座標のサポートが限定的</li>
                  <li>✗ ST_3DDistance() が存在しない</li>
                  <li>✗ 3D空間関数がほとんどない</li>
                  <li>✗ 手動計算による近似が必要</li>
                  <li>✗ 本格的な3D空間分析には不向き</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
