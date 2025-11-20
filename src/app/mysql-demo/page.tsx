'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });

interface NearbyResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  distance: number;
}

interface NearbyApiResponse {
  success: boolean;
  center: { lat: number; lon: number };
  radius: number;
  count: number;
  results: NearbyResult[];
  error?: string;
}

interface RouteInfo {
  id: number;
  name: string;
  pathWkt: string;
}

interface Intersection {
  routeId: number;
  routeName: string;
  noFlyZoneName: string;
  routeWkt: string;
  zoneWkt: string;
}

interface IntersectionApiResponse {
  success: boolean;
  totalRoutes: number;
  intersectingCount: number;
  allRoutes: RouteInfo[];
  intersections: Intersection[];
  error?: string;
}

interface BufferIntersection {
  zoneId: number;
  zoneName: string;
  zoneWkt: string;
  zoneAreaDegreesSquared: number;
  zoneAreaSqmApproximate: number;
  intersectionWkt: string;
  intersectionAreaDegreesSquared: number;
  intersectionAreaSqmApproximate: number;
  overlapPercentageApproximate: number;
  accuracyWarning: string;
}

interface BufferAnalysisResponse {
  success: boolean;
  warning?: string;
  point: {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    locationWkt: string;
  };
  buffer: {
    distance: number;
    wkt: string;
    areaDegreesSquared: number;
    areaSqmApproximate: number;
    accuracyWarning: string;
  };
  intersections: BufferIntersection[];
  error?: string;
}

export default function MySQLDemo() {
  const [lat, setLat] = useState('35.681236');
  const [lon, setLon] = useState('139.767125');
  const [radius, setRadius] = useState('1000');
  const [loading, setLoading] = useState(false);
  const [nearbyResult, setNearbyResult] = useState<NearbyApiResponse | null>(null);
  const [intersectionResult, setIntersectionResult] = useState<IntersectionApiResponse | null>(null);
  const [bufferAnalysis, setBufferAnalysis] = useState<BufferAnalysisResponse | null>(null);
  const [selectedPointId, setSelectedPointId] = useState(1);
  const [bufferDistance, setBufferDistance] = useState('500');

  const handleNearbySearch = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/mysql/nearby-pads?lat=${lat}&lon=${lon}&radius=${radius}`
      );
      const data = await response.json();
      setNearbyResult(data);
    } catch (error) {
      console.error('Search error:', error);
      setNearbyResult({
        success: false,
        error: 'Failed to fetch data',
        center: { lat: 0, lon: 0 },
        radius: 0,
        count: 0,
        results: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleIntersectionCheck = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/mysql/intersecting-routes');
      const data = await response.json();
      setIntersectionResult(data);
    } catch (error) {
      console.error('Intersection check error:', error);
      setIntersectionResult({
        success: false,
        error: 'Failed to fetch data',
        totalRoutes: 0,
        intersectingCount: 0,
        allRoutes: [],
        intersections: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBufferAnalysis = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/mysql/buffer-analysis?pointId=${selectedPointId}&distance=${bufferDistance}`
      );
      const data = await response.json();
      setBufferAnalysis(data);
    } catch (error) {
      console.error('Buffer analysis error:', error);
      setBufferAnalysis({
        success: false,
        error: 'Failed to fetch data',
        point: {
          id: 0,
          name: '',
          latitude: 0,
          longitude: 0,
          locationWkt: '',
        },
        buffer: {
          distance: 0,
          wkt: '',
          areaDegreesSquared: 0,
          areaSqmApproximate: 0,
          accuracyWarning: '',
        },
        intersections: [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleIntersectionCheck();
    handleBufferAnalysis();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-blue-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link
            href="/"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            ← ホームに戻る
          </Link>
        </div>

        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2 text-blue-800 dark:text-blue-300">
            MySQL Spatial Demo
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mb-8">
            MySQL の Spatial 拡張機能を使った地理空間データ処理
          </p>

          {/* Search Form */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
              近隣離着陸地点の検索
            </h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  緯度 (Latitude)
                </label>
                <input
                  type="text"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="35.681236"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  経度 (Longitude)
                </label>
                <input
                  type="text"
                  value={lon}
                  onChange={(e) => setLon(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="139.767125"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  半径 (meters)
                </label>
                <input
                  type="text"
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="1000"
                />
              </div>
            </div>
            <button
              onClick={handleNearbySearch}
              disabled={loading}
              className="mt-4 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              {loading ? '検索中...' : '検索'}
            </button>
          </div>

          {/* Buffer Analysis Form - Shows MySQL's Limitations */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6 border-2 border-orange-400 dark:border-orange-600">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                バッファ分析（精度に制限あり）
              </h2>
              <span className="px-3 py-1 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 text-xs font-bold rounded-full">
                平面計算のみ
              </span>
            </div>
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border-2 border-red-400 dark:border-red-600 rounded">
              <h3 className="text-sm font-bold text-red-800 dark:text-red-300 mb-2">
                🚨 重大な制限：MySQLのST_Bufferが機能していません
              </h3>
              <ul className="text-sm text-red-700 dark:text-red-300 space-y-1 list-disc list-inside">
                <li>MySQLのST_Bufferは地理座標系（SRID 4326）で正しく動作しません</li>
                <li>10kmのバッファを指定しても、実際には<strong>数センチメートル</strong>のバッファしか作成されません</li>
                <li>そのため、<strong>明らかに重なっている禁止空域も検出できません</strong></li>
                <li>これはMySQLの根本的な制限であり、実用的なバッファ分析は不可能です</li>
              </ul>
              <p className="text-sm text-red-700 dark:text-red-300 mt-2 font-semibold">
                → バッファ分析が必要な場合は、必ずPostGISを使用してください
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  離着陸地点
                </label>
                <select
                  value={selectedPointId}
                  onChange={(e) => setSelectedPointId(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="1">東京駅離着陸地点</option>
                  <option value="2">丸の内離着陸地点</option>
                  <option value="3">八重洲離着陸地点</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  バッファ距離 (meters)
                </label>
                <select
                  value={bufferDistance}
                  onChange={(e) => setBufferDistance(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="500">500m</option>
                  <option value="1000">1km (1,000m)</option>
                  <option value="5000">5km (5,000m)</option>
                  <option value="10000">10km (10,000m)</option>
                </select>
              </div>
            </div>
            <button
              onClick={handleBufferAnalysis}
              disabled={loading}
              className="mt-4 w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              {loading ? '分析中...' : 'バッファ分析実行（精度低）'}
            </button>
          </div>

          {/* Map with all data */}
          {(nearbyResult || intersectionResult) && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
                地図表示
              </h2>
              <MapView
                center={{ lat: nearbyResult?.center.lat || 35.681236, lng: nearbyResult?.center.lon || 139.767125 }}
                zoom={13}
                points={nearbyResult?.results || []}
                searchCenter={nearbyResult ? { lat: nearbyResult.center.lat, lng: nearbyResult.center.lon } : undefined}
                searchRadius={nearbyResult?.radius}
                noFlyZone={[
                  { lat: 35.6852, lng: 139.7513 },
                  { lat: 35.6762, lng: 139.7513 },
                  { lat: 35.6762, lng: 139.7632 },
                  { lat: 35.6852, lng: 139.7632 },
                ]}
                flightRoutes={intersectionResult ? [
                  {
                    name: '東京駅北ルート',
                    path: [
                      { lat: 35.681236, lng: 139.767125 },
                      { lat: 35.690, lng: 139.767 },
                      { lat: 35.700, lng: 139.768 },
                    ],
                    intersects: intersectionResult.intersections.some(i => i.routeName === '東京駅北ルート'),
                  },
                  {
                    name: '東京駅西ルート（禁止空域通過）',
                    path: [
                      { lat: 35.681236, lng: 139.767125 },
                      { lat: 35.680, lng: 139.757 },
                      { lat: 35.678, lng: 139.750 },
                    ],
                    intersects: intersectionResult.intersections.some(i => i.routeName === '東京駅西ルート（禁止空域通過）'),
                  },
                ] : []}
                bufferZones={bufferAnalysis && bufferAnalysis.success ? [{
                  center: { lat: bufferAnalysis.point.latitude, lng: bufferAnalysis.point.longitude },
                  radius: bufferAnalysis.buffer.distance,
                  name: `バッファ ${bufferAnalysis.buffer.distance}m`,
                  fillColor: '#FFA500',
                  strokeColor: '#FF8C00',
                }] : []}
              />
            </div>
          )}

          {/* Nearby Results */}
          {nearbyResult && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
                検索結果
              </h2>
              {nearbyResult.success ? (
                <>
                  <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      中心座標: ({nearbyResult.center.lat}, {nearbyResult.center.lon}) / 半径:{' '}
                      {nearbyResult.radius}m / 見つかった地点: {nearbyResult.count}件
                    </p>
                  </div>
                  {nearbyResult.results.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                              ID
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                              名称
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                              緯度
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                              経度
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                              距離 (m)
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                          {nearbyResult.results.map((item) => (
                            <tr key={item.id}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                {item.id}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                {item.name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                {item.latitude}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                {item.longitude}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                {item.distance}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-gray-600 dark:text-gray-400">
                      指定範囲内に離着陸地点が見つかりませんでした。
                    </p>
                  )}
                </>
              ) : (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded">
                  <p className="text-red-700 dark:text-red-300">
                    エラー: {nearbyResult.error}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Intersection Results */}
          {intersectionResult && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
                飛行ルートと禁止空域の交差判定
              </h2>
              {intersectionResult.success ? (
                <>
                  <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      全飛行ルート: {intersectionResult.totalRoutes}件 /{' '}
                      禁止空域と交差するルート: {intersectionResult.intersectingCount}件
                    </p>
                  </div>
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-700 dark:text-gray-300">全飛行ルート</h3>
                    {intersectionResult.allRoutes.map((route) => {
                      const intersects = intersectionResult.intersections.some(
                        (i) => i.routeId === route.id
                      );
                      return (
                        <div
                          key={route.id}
                          className={`p-3 rounded ${
                            intersects
                              ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                              : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-2xl ${
                                intersects ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
                              }`}
                            >
                              {intersects ? '⚠️' : '✓'}
                            </span>
                            <div>
                              <p className="font-medium text-gray-800 dark:text-gray-200">
                                {route.name}
                              </p>
                              {intersects && (
                                <p className="text-sm text-red-700 dark:text-red-300">
                                  禁止空域と交差しています
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded">
                  <p className="text-red-700 dark:text-red-300">
                    エラー: {intersectionResult.error}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Buffer Analysis Results - Shows MySQL's Limitations */}
          {bufferAnalysis && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6 border-2 border-orange-400 dark:border-orange-600">
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                  バッファ分析結果（精度低）
                </h2>
                <span className="px-3 py-1 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 text-xs font-bold rounded-full">
                  平面計算
                </span>
              </div>

              {bufferAnalysis.success ? (
                <>
                  {bufferAnalysis.warning && (
                    <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded">
                      <p className="text-sm text-red-700 dark:text-red-300">
                        ⚠️ {bufferAnalysis.warning}
                      </p>
                    </div>
                  )}

                  <div className="mb-4 p-4 bg-orange-50 dark:bg-orange-900/20 rounded">
                    <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">
                      {bufferAnalysis.point.name}
                    </h3>
                    <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-700 dark:text-gray-300">
                      <div>
                        <p>座標: ({bufferAnalysis.point.latitude.toFixed(6)}, {bufferAnalysis.point.longitude.toFixed(6)})</p>
                        <p>バッファ距離: {bufferAnalysis.buffer.distance}m</p>
                      </div>
                      <div>
                        <p className="font-semibold text-orange-700 dark:text-orange-400">バッファゾーン面積（近似値）:</p>
                        <p className="text-lg font-bold text-orange-600 dark:text-orange-400">
                          {bufferAnalysis.buffer.areaSqmApproximate.toLocaleString()} m²
                        </p>
                        <p className="text-xs text-red-600 dark:text-red-400">
                          ⚠️ 平面計算のため不正確
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          (約 {(bufferAnalysis.buffer.areaSqmApproximate / 10000).toFixed(2)} ヘクタール)
                        </p>
                      </div>
                    </div>
                  </div>

                  {bufferAnalysis.intersections.length > 0 ? (
                    <div>
                      <h3 className="font-semibold mb-3 text-red-700 dark:text-red-400">
                        ⚠️ 禁止空域との重なりが検出されました（近似計算）
                      </h3>
                      <div className="space-y-4">
                        {bufferAnalysis.intersections.map((intersection, idx) => (
                          <div
                            key={idx}
                            className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded"
                          >
                            <p className="font-medium text-red-800 dark:text-red-300 mb-3">
                              {intersection.zoneName}
                            </p>
                            <div className="grid md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <p className="text-gray-600 dark:text-gray-400">禁止空域面積（近似）</p>
                                <p className="font-semibold text-gray-800 dark:text-gray-200">
                                  {intersection.zoneAreaSqmApproximate.toLocaleString()} m²
                                </p>
                              </div>
                              <div>
                                <p className="text-gray-600 dark:text-gray-400">重なり面積（近似）</p>
                                <p className="font-semibold text-red-700 dark:text-red-400">
                                  {intersection.intersectionAreaSqmApproximate.toLocaleString()} m²
                                </p>
                              </div>
                              <div>
                                <p className="text-gray-600 dark:text-gray-400">バッファに対する割合（近似）</p>
                                <p className="font-bold text-lg text-red-700 dark:text-red-400">
                                  {intersection.overlapPercentageApproximate}%
                                </p>
                              </div>
                            </div>
                            <div className="mt-3 p-3 bg-orange-50 dark:bg-orange-900/20 rounded border border-orange-200 dark:border-orange-800">
                              <p className="text-xs font-semibold text-orange-800 dark:text-orange-300 mb-1">
                                ⚠️ MySQLの制限
                              </p>
                              <ul className="text-xs text-orange-700 dark:text-orange-400 space-y-1">
                                <li>• Geometry型（平面）のみサポート - 球面計算不可</li>
                                <li>• 緯度経度を平面座標として扱うため距離と面積が不正確</li>
                                <li>• メートル→度への変換が近似値（緯度によって誤差が変わる）</li>
                                <li>• 実用には PostGIS の Geography型が必要</li>
                              </ul>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded">
                        <p className="text-green-700 dark:text-green-300 font-medium">
                          ✓ このバッファゾーンは禁止空域と重なっていません（近似計算）
                        </p>
                      </div>
                      <div className="p-4 bg-red-50 dark:bg-red-900/20 border-2 border-red-500 dark:border-red-600 rounded">
                        <h4 className="text-sm font-bold text-red-800 dark:text-red-300 mb-2">
                          🚨 警告：この結果は信頼できません
                        </h4>
                        <p className="text-sm text-red-700 dark:text-red-300 mb-2">
                          MySQLのST_Bufferが地理座標系で正しく動作していないため、この「重なりなし」判定は<strong>誤検出</strong>です。
                        </p>
                        <ul className="text-sm text-red-700 dark:text-red-300 space-y-1 list-disc list-inside">
                          <li>実際のバッファ：数センチメートル程度（10kmではない）</li>
                          <li>検出能力：ほぼゼロ（地図上で明らかに重なっていても検出不可）</li>
                          <li>実用性：<strong>使用不可</strong></li>
                        </ul>
                        <p className="text-sm text-red-800 dark:text-red-300 mt-3 font-bold">
                          → PostgreSQL/PostGISと比較して、違いを確認してください
                        </p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded">
                  <p className="text-red-700 dark:text-red-300">
                    エラー: {bufferAnalysis.error}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Info Section */}
          <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2 text-blue-800 dark:text-blue-300">
              使用している MySQL Spatial 関数
            </h3>
            <ul className="space-y-2 text-sm text-blue-700 dark:text-blue-400">
              <li>
                • <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">ST_Distance_Sphere()</code>{' '}
                - 2点間の球面距離をメートルで計算
              </li>
              <li>
                • <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">ST_GeomFromText()</code>{' '}
                - WKTテキストからジオメトリを作成
              </li>
              <li>
                • <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">ST_Intersects()</code>{' '}
                - 2つのジオメトリが空間的に交差するかを判定
              </li>
              <li>
                • <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">ST_Buffer()</code>{' '}
                - バッファゾーン生成（Geometry型のみ - 平面計算）
              </li>
              <li>
                • <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">ST_Intersection()</code>{' '}
                - ジオメトリの重なり部分を抽出
              </li>
              <li>
                • <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">ST_Area()</code>{' '}
                - 面積計算（Geometry型 - 平方度単位）
              </li>
              <li>• POINT型 - 位置情報を格納 (SRID 4326 = WGS84)</li>
              <li>• LINESTRING型 - 飛行ルートを格納</li>
              <li>• POLYGON型 - 禁止空域を格納</li>
            </ul>
            <div className="mt-4 p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded">
              <p className="text-xs font-semibold text-orange-800 dark:text-orange-300 mb-2">
                ⚠️ MySQLの制限事項
              </p>
              <ul className="text-xs text-orange-700 dark:text-orange-400 space-y-1">
                <li>• <strong>Geometry型のみ</strong> - 平面座標系での計算のみサポート</li>
                <li>• <strong>Geography型なし</strong> - 球面（測地）計算は限定的</li>
                <li>• <strong>面積計算の精度</strong> - 平方度単位。メートル換算は近似値</li>
                <li>• <strong>バッファ生成の精度</strong> - 緯度経度を平面として扱うため不正確</li>
                <li>• <strong>実用性</strong> - 基本的な距離検索・交差判定のみ推奨</li>
                <li>• <strong>高度な分析</strong> - 面積計算やバッファ分析には PostGIS を推奨</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
