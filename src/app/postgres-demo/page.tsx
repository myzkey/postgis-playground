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
  zoneAreaSqm: number;
  intersectionWkt: string;
  intersectionAreaSqm: number;
  overlapPercentage: number;
}

interface BufferAnalysisResponse {
  success: boolean;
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
    areaSqm: number;
  };
  intersections: BufferIntersection[];
  error?: string;
}

export default function PostgresDemo() {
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
        `/api/postgres/nearby-pads?lat=${lat}&lon=${lon}&radius=${radius}`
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
      const response = await fetch('/api/postgres/intersecting-routes');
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
        `/api/postgres/buffer-analysis?pointId=${selectedPointId}&distance=${bufferDistance}`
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
          areaSqm: 0,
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
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-green-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link
            href="/"
            className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
          >
            ← ホームに戻る
          </Link>
        </div>

        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2 text-green-800 dark:text-green-300">
            PostgreSQL/PostGIS Demo
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mb-8">
            PostGIS の Geography 型と空間関数を使った高度な地理空間データ処理
          </p>

          {/* Nearby Pads Search */}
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
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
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
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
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
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                  placeholder="1000"
                />
              </div>
            </div>
            <button
              onClick={handleNearbySearch}
              disabled={loading}
              className="mt-4 w-full bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              {loading ? '検索中...' : '検索'}
            </button>
          </div>

          {/* Buffer Analysis Form - PostGIS Exclusive Feature */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6 border-2 border-yellow-400 dark:border-yellow-600">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                バッファ分析（PostGIS独自機能）
              </h2>
              <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 text-xs font-bold rounded-full">
                PostGIS限定
              </span>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              離着陸地点から指定距離のバッファゾーンを生成し、禁止空域との重なり面積を正確に計算します。
              Geography型を使用した球面上での正確な計算が可能です。
            </p>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  離着陸地点
                </label>
                <select
                  value={selectedPointId}
                  onChange={(e) => setSelectedPointId(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 dark:bg-gray-700 dark:text-white"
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
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 dark:bg-gray-700 dark:text-white"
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
              className="mt-4 w-full bg-yellow-500 hover:bg-yellow-600 disabled:bg-yellow-300 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              {loading ? '分析中...' : 'バッファ分析実行'}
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
                  fillColor: '#FBBC04',
                  strokeColor: '#F9AB00',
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
                  <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 rounded">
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

          {/* Intersection Check */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                禁止空域との交差チェック
              </h2>
              <button
                onClick={handleIntersectionCheck}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                再チェック
              </button>
            </div>

            {intersectionResult && (
              <>
                {intersectionResult.success ? (
                  <>
                    <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 rounded">
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        全ルート数: {intersectionResult.totalRoutes} / 禁止空域と交差:{' '}
                        {intersectionResult.intersectingCount}件
                      </p>
                    </div>

                    <div className="mb-4">
                      <h3 className="font-semibold mb-2 text-gray-800 dark:text-gray-200">
                        全飛行ルート
                      </h3>
                      <ul className="space-y-2">
                        {intersectionResult.allRoutes.map((route) => (
                          <li
                            key={route.id}
                            className={`p-3 rounded ${
                              intersectionResult.intersections.some(
                                (i) => i.routeId === route.id
                              )
                                ? 'bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700'
                                : 'bg-gray-100 dark:bg-gray-700'
                            }`}
                          >
                            <div className="font-medium text-gray-900 dark:text-gray-100">
                              {route.name}
                              {intersectionResult.intersections.some(
                                (i) => i.routeId === route.id
                              ) && (
                                <span className="ml-2 text-red-600 dark:text-red-400 text-sm">
                                  ⚠ 禁止空域と交差
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-600 dark:text-gray-400 mt-1 font-mono">
                              {route.pathWkt}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {intersectionResult.intersections.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-2 text-gray-800 dark:text-gray-200">
                          交差詳細
                        </h3>
                        <div className="space-y-3">
                          {intersectionResult.intersections.map((intersection, idx) => (
                            <div
                              key={idx}
                              className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded"
                            >
                              <p className="font-medium text-red-800 dark:text-red-300">
                                {intersection.routeName} が {intersection.noFlyZoneName}{' '}
                                と交差しています
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded">
                    <p className="text-red-700 dark:text-red-300">
                      エラー: {intersectionResult.error}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Buffer Analysis Results - PostGIS Exclusive */}
          {bufferAnalysis && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6 border-2 border-yellow-400 dark:border-yellow-600">
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                  バッファ分析結果
                </h2>
                <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 text-xs font-bold rounded-full">
                  PostGIS限定
                </span>
              </div>

              {bufferAnalysis.success ? (
                <>
                  <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                    <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">
                      {bufferAnalysis.point.name}
                    </h3>
                    <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-700 dark:text-gray-300">
                      <div>
                        <p>座標: ({bufferAnalysis.point.latitude.toFixed(6)}, {bufferAnalysis.point.longitude.toFixed(6)})</p>
                        <p>バッファ距離: {bufferAnalysis.buffer.distance}m</p>
                      </div>
                      <div>
                        <p className="font-semibold">バッファゾーン面積:</p>
                        <p className="text-lg font-bold text-yellow-700 dark:text-yellow-400">
                          {bufferAnalysis.buffer.areaSqm.toLocaleString()} m²
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          (約 {(bufferAnalysis.buffer.areaSqm / 10000).toFixed(2)} ヘクタール)
                        </p>
                      </div>
                    </div>
                  </div>

                  {bufferAnalysis.intersections.length > 0 ? (
                    <div>
                      <h3 className="font-semibold mb-3 text-red-700 dark:text-red-400">
                        ⚠️ 禁止空域との重なりが検出されました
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
                                <p className="text-gray-600 dark:text-gray-400">禁止空域面積</p>
                                <p className="font-semibold text-gray-800 dark:text-gray-200">
                                  {intersection.zoneAreaSqm.toLocaleString()} m²
                                </p>
                              </div>
                              <div>
                                <p className="text-gray-600 dark:text-gray-400">重なり面積</p>
                                <p className="font-semibold text-red-700 dark:text-red-400">
                                  {intersection.intersectionAreaSqm.toLocaleString()} m²
                                </p>
                              </div>
                              <div>
                                <p className="text-gray-600 dark:text-gray-400">バッファに対する割合</p>
                                <p className="font-bold text-lg text-red-700 dark:text-red-400">
                                  {intersection.overlapPercentage}%
                                </p>
                              </div>
                            </div>
                            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                              <p className="text-xs font-semibold text-blue-800 dark:text-blue-300 mb-1">
                                💡 PostGISの高度な機能
                              </p>
                              <ul className="text-xs text-blue-700 dark:text-blue-400 space-y-1">
                                <li>• Geography型による球面上での正確なバッファ生成</li>
                                <li>• ST_Intersection()による重なり部分のジオメトリ抽出</li>
                                <li>• ST_Area()による平方メートル単位での面積計算</li>
                                <li>• MySQLでは同等の精度での実装が困難</li>
                              </ul>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded">
                      <p className="text-green-700 dark:text-green-300 font-medium">
                        ✓ このバッファゾーンは禁止空域と重なっていません
                      </p>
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
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2 text-green-800 dark:text-green-300">
              使用している PostGIS 関数
            </h3>
            <ul className="space-y-2 text-sm text-green-700 dark:text-green-400">
              <li>
                • <code className="bg-green-100 dark:bg-green-900 px-2 py-1 rounded">ST_DWithin()</code>{' '}
                - 指定距離内のオブジェクトを効率的に検索
              </li>
              <li>
                • <code className="bg-green-100 dark:bg-green-900 px-2 py-1 rounded">ST_Distance()</code>{' '}
                - Geography型での正確な測地距離計算
              </li>
              <li>
                • <code className="bg-green-100 dark:bg-green-900 px-2 py-1 rounded">ST_Intersects()</code>{' '}
                - ジオメトリ同士の交差判定
              </li>
              <li>
                • <code className="bg-green-100 dark:bg-green-900 px-2 py-1 rounded">ST_Buffer()</code>{' '}
                - 指定距離のバッファゾーンを生成（Geography型で球面計算）
              </li>
              <li>
                • <code className="bg-green-100 dark:bg-green-900 px-2 py-1 rounded">ST_Intersection()</code>{' '}
                - ジオメトリの重なり部分を抽出
              </li>
              <li>
                • <code className="bg-green-100 dark:bg-green-900 px-2 py-1 rounded">ST_Area()</code>{' '}
                - Geography型での正確な面積計算（平方メートル）
              </li>
              <li>
                • Geography(Point/Polygon/LineString, 4326) - 測地座標系での正確な計算
              </li>
            </ul>
            <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded">
              <p className="text-xs font-semibold text-yellow-800 dark:text-yellow-300 mb-2">
                🌟 PostGISの優位性
              </p>
              <ul className="text-xs text-yellow-700 dark:text-yellow-400 space-y-1">
                <li>• Geography型による地球の曲面を考慮した正確な計算</li>
                <li>• バッファ生成、面積計算、交差部分の抽出など高度な空間演算</li>
                <li>• 3D/4D空間データ、ラスタデータのサポート</li>
                <li>• QGIS、GeoServer等のGISツールとの高度な統合</li>
                <li>• MySQLでは基本的な距離計算と交差判定のみサポート</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
