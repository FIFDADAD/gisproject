/**
 * 交通数据服务
 * 模拟城市道路交通时空数据
 * 支持：路由规划、告警、历史回放、数据导出、多城市
 */

// 模拟多城市数据
const citiesData = {
  beijing: {
    name: '北京',
    center: [116.397428, 39.90923],
    zoom: 13
  },
  shanghai: {
    name: '上海',
    center: [121.472644, 31.231706],
    zoom: 13
  },
  shenzhen: {
    name: '深圳',
    center: [114.057355, 22.543099],
    zoom: 13
  }
}

// 模拟北京主要道路数据
const beij_roads = [
  {
    id: 'R001',
    name: '中山路',
    coordinates: [
      [116.397428, 39.90923],
      [116.397428, 39.91023],
      [116.398428, 39.91123],
      [116.399428, 39.91223]
    ],
    type: '主干道',
    length: 2.5
  },
  {
    id: 'R002',
    name: '解放路',
    coordinates: [
      [116.400428, 39.90923],
      [116.401428, 39.90923],
      [116.402428, 39.90923],
      [116.403428, 39.90923]
    ],
    type: '主干道',
    length: 3.0
  },
  {
    id: 'R003',
    name: '建设路',
    coordinates: [
      [116.397428, 39.91323],
      [116.398428, 39.91323],
      [116.399428, 39.91323]
    ],
    type: '次干道',
    length: 1.8
  },
  {
    id: 'R004',
    name: '人民路',
    coordinates: [
      [116.401428, 39.91123],
      [116.401428, 39.91223],
      [116.401428, 39.91323]
    ],
    type: '主干道',
    length: 2.2
  }
]

// 上海道路数据
const shanghai_roads = [
  {
    id: 'S001',
    name: '南京路',
    coordinates: [[121.472644, 31.231706], [121.473644, 31.231706], [121.474644, 31.231706]],
    type: '主干道',
    length: 2.0
  },
  {
    id: 'S002',
    name: '浦东大道',
    coordinates: [[121.510000, 31.230000], [121.510000, 31.240000], [121.510000, 31.250000]],
    type: '主干道',
    length: 2.2
  }
]

// 深圳道路数据
const shenzhen_roads = [
  {
    id: 'Z001',
    name: '华强北路',
    coordinates: [[114.057355, 22.543099], [114.058355, 22.543099], [114.059355, 22.543099]],
    type: '主干道',
    length: 1.8
  },
  {
    id: 'Z002',
    name: '滨河大道',
    coordinates: [[114.060000, 22.545000], [114.060000, 22.550000], [114.060000, 22.555000]],
    type: '主干道',
    length: 1.5
  }
]

// 城市-道路映射
const cityRoads = {
  beijing: beij_roads,
  shanghai: shanghai_roads,
  shenzhen: shenzhen_roads
}

function generateTimeSeriesData(startTime, hours = 24) {
  const data = []
  const baseTime = new Date(startTime)
  
  for (let i = 0; i < hours; i++) {
    const time = new Date(baseTime.getTime() + i * 60 * 60 * 1000)
    data.push({
      time: time.toISOString(),
      hour: time.getHours(),
      trafficFlow: Math.floor(Math.random() * 2000) + 500,
      congestionIndex: Math.random() * 5 + 1,
      averageSpeed: Math.floor(Math.random() * 40) + 20
    })
  }
  
  return data
}

// 生成道路实时交通数据
function generateRoadTrafficData(roadId, time) {
  return {
    roadId,
    time,
    trafficFlow: Math.floor(Math.random() * 2000) + 500,
    congestionIndex: Math.random() * 5 + 1,
    averageSpeed: Math.floor(Math.random() * 40) + 20,
    status: Math.random() > 0.7 ? '拥堵' : Math.random() > 0.4 ? '缓慢' : '畅通'
  }
}

export default {
  // ============ 基础方法（原有）============
  
  // 获取所有道路信息
  getRoads(cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(cityRoads[cityCode] || beij_roads)
      }, 300)
    })
  },

  // 获取道路实时交通数据
  getRoadTrafficData(roadId, time = new Date(), cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roads = cityRoads[cityCode] || beij_roads
        const road = roads.find(r => r.id === roadId)
        const trafficData = generateRoadTrafficData(roadId, time)
        // 附加道路名称信息
        if (road) {
          trafficData.roadName = road.name
          trafficData.coordinates = road.coordinates
        }
        resolve(trafficData)
      }, 200)
    })
  },

  // 获取所有道路的实时交通数据
  getAllRoadsTrafficData(time = new Date(), cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roads = cityRoads[cityCode] || beij_roads
        const data = roads.map(road => ({
          ...generateRoadTrafficData(road.id, time),
          roadName: road.name,
          coordinates: road.coordinates
        }))
        resolve(data)
      }, 300)
    })
  },

  // 获取时间序列数据
  getTimeSeriesData(roadId, startTime, hours = 24) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(generateTimeSeriesData(startTime, hours))
      }, 400)
    })
  },

  // 获取空间分析数据（热力图数据）
  getSpatialAnalysisData(time = new Date(), cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roads = cityRoads[cityCode] || beij_roads
        const heatmapData = []
        roads.forEach(road => {
          road.coordinates.forEach((coord, index) => {
            if (index < road.coordinates.length - 1) {
              const midPoint = [
                (coord[0] + road.coordinates[index + 1][0]) / 2,
                (coord[1] + road.coordinates[index + 1][1]) / 2
              ]
              heatmapData.push({
                lng: midPoint[0],
                lat: midPoint[1],
                count: Math.floor(Math.random() * 100) + 10,
                time: time instanceof Date ? time.toISOString() : new Date(time).toISOString()
              })
            }
          })
        })
        resolve(heatmapData)
      }, 300)
    })
  },

  // 获取拥堵路段排行
  getCongestionRanking(limit = 10, cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roads = cityRoads[cityCode] || beij_roads
        const ranking = roads.map(road => ({
          roadId: road.id,
          roadName: road.name,
          congestionIndex: Math.random() * 5 + 1,
          trafficFlow: Math.floor(Math.random() * 2000) + 500,
          status: Math.random() > 0.6 ? '拥堵' : Math.random() > 0.3 ? '缓慢' : '畅通'
        }))
          .sort((a, b) => b.congestionIndex - a.congestionIndex)
          .slice(0, limit)
        resolve(ranking)
      }, 300)
    })
  },

  // ============ 新功能 1: 路线规划 ============
  // 规划路线（基于拥堵指数评分）
  planRoute(startRoadId, endRoadId, cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roads = cityRoads[cityCode] || beij_roads
        const startRoad = roads.find(r => r.id === startRoadId)
        const endRoad = roads.find(r => r.id === endRoadId)
        
        if (!startRoad || !endRoad) {
          resolve(null)
          return
        }

        // 简单路线：模拟中间经过的路段
        const intermediateRoads = roads.filter(r => 
          r.id !== startRoadId && r.id !== endRoadId
        ).slice(0, 2)

        const routeRoads = [startRoad, ...intermediateRoads, endRoad]
        const totalDistance = routeRoads.reduce((sum, r) => sum + r.length, 0)
        
        // 评估拥堵情况：随机生成每段的拥堵指数并计算平均
        const routeDetails = routeRoads.map(road => ({
          roadId: road.id,
          roadName: road.name,
          distance: road.length,
          congestionIndex: Math.random() * 5 + 1,
          estimatedTime: Math.ceil(road.length / (Math.random() * 30 + 10)) // 分钟
        }))

        const avgCongestion = routeDetails.reduce((sum, r) => sum + r.congestionIndex, 0) / routeDetails.length
        const totalTime = routeDetails.reduce((sum, r) => sum + r.estimatedTime, 0)

        resolve({
          routeId: `R_${Date.now()}`,
          startRoadId,
          endRoadId,
          totalDistance,
          totalTime,
          avgCongestion,
          routeDetails,
          recommendedLevel: avgCongestion > 3.5 ? '不推荐' : avgCongestion > 2 ? '一般' : '推荐',
          alternativeRoutes: [] // 可扩展为多条路线
        })
      }, 500)
    })
  },

  // ============ 新功能 2: 实时告警 ============
  // 获取设定时间内的拥堵告警
  getTrafficAlerts(cityCode = 'beijing', congestionThreshold = 3.5) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roads = cityRoads[cityCode] || beij_roads
        const alerts = roads
          .map(road => ({
            ...generateRoadTrafficData(road.id, new Date()),
            roadName: road.name,
            roadId: road.id
          }))
          .filter(data => data.congestionIndex >= congestionThreshold)
          .map((data, idx) => ({
            alertId: `A_${idx}_${Date.now()}`,
            roadId: data.roadId,
            roadName: data.roadName,
            severity: data.congestionIndex > 4 ? '严重' : '中等',
            congestionIndex: data.congestionIndex,
            timestamp: new Date(),
            message: `${data.roadName}拥堵，拥堵指数：${data.congestionIndex.toFixed(2)}`
          }))

        resolve(alerts)
      }, 300)
    })
  },

  // ============ 新功能 3: 历史数据回放 ============
  // 获取历史时段的交通数据快照（用于时间轴回放）
  getHistoricalSnapshot(time, cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roads = cityRoads[cityCode] || beij_roads
        const snapshot = {
          timestamp: time instanceof Date ? time : new Date(time),
          roads: roads.map(road => ({
            ...generateRoadTrafficData(road.id, time),
            roadName: road.name,
            coordinates: road.coordinates
          }))
        }
        resolve(snapshot)
      }, 200)
    })
  },

  // 获取时间范围内的多个快照（用于回放动画）
  getHistoricalSnapshots(startTime, endTime, intervalMinutes = 30, cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const snapshots = []
        let current = new Date(startTime)
        
        while (current <= endTime) {
          const snap = {
            timestamp: new Date(current),
            roads: (cityRoads[cityCode] || beij_roads).map(road => ({
              ...generateRoadTrafficData(road.id, current),
              roadName: road.name,
              coordinates: road.coordinates
            }))
          }
          snapshots.push(snap)
          current = new Date(current.getTime() + intervalMinutes * 60 * 1000)
        }

        resolve(snapshots)
      }, 500)
    })
  },

  // ============ 新功能 4: 数据导出 ============
  // 生成可导出的统计报告
  generateReport(startTime, endTime, reportType = 'daily', cityCode = 'beijing') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roads = cityRoads[cityCode] || beij_roads
        const hours = Math.ceil((endTime - startTime) / (60 * 60 * 1000))
        
        const reportData = {
          reportId: `RPT_${Date.now()}`,
          cityCode,
          reportType,
          startTime,
          endTime,
          generatedAt: new Date(),
          summary: {
            totalRoads: roads.length,
            congestionRoads: Math.floor(Math.random() * 5) + 2,
            averageSpeed: Math.floor(Math.random() * 30) + 15,
            peakHour: Math.floor(Math.random() * 23) + 7,
            trafficFlow: Math.floor(Math.random() * 50000) + 10000
          },
          hourlyData: Array.from({ length: Math.min(hours, 24) }, (_, i) => ({
            hour: i,
            avgCongestion: Math.random() * 5,
            trafficFlow: Math.floor(Math.random() * 2000) + 500,
            averageSpeed: Math.floor(Math.random() * 40) + 20
          })),
          roadData: roads.map(road => ({
            roadId: road.id,
            roadName: road.name,
            type: road.type,
            length: road.length,
            avgCongestion: Math.random() * 5,
            avgSpeed: Math.floor(Math.random() * 40) + 20,
            totalFlow: Math.floor(Math.random() * 100000) + 10000
          }))
        }

        resolve(reportData)
      }, 400)
    })
  },

  // 生成 CSV 格式数据
  exportAsCSV(reportData) {
    let csv = '时间,道路名称,拥堵指数,平均速度,流量\n'
    reportData.roadData.forEach(road => {
      csv += `${reportData.startTime},${road.roadName},${road.avgCongestion.toFixed(2)},${road.avgSpeed},${road.totalFlow}\n`
    })
    return csv
  },

  // ============ 新功能 5: 多城市支持 ============
  // 获取所有城市
  getAllCities() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(Object.keys(citiesData).map(code => ({
          code,
          ...citiesData[code]
        })))
      }, 100)
    })
  },

  // 获取城市信息
  getCityInfo(cityCode) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(citiesData[cityCode] || citiesData.beijing)
      }, 100)
    })
  }
}








