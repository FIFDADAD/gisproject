<template>
  <div id="app">
    <el-container class="app-container">
      <!-- 顶部导航栏 -->
      <el-header class="app-header">
        <div class="header-content">
          <h1 class="app-title">
            <i class="el-icon-location"></i>
            城市道路交通时空信息服务系统
          </h1>
          <div class="header-info">
            <span class="current-time">{{ currentTimeStr }}</span>
          </div>
        </div>
      </el-header>

      <el-container class="main-container">
        <!-- 左侧控制面板 -->
        <el-aside width="380px" class="left-panel">
          <!-- 城市切换 -->
          <CitySelector :current-city-code="cityCode" @city-change="handleCityChange" />
          
          <!-- 路线规划 -->
          <RoutePanel 
            :city-code="cityCode" 
            @route-planned="handleRoutePlanned"
          />
          
          <!-- 原有的控制面板 -->
          <ControlPanel
            :city-code="cityCode"
            :total-roads="roads.length"
            :congestion-count="congestionCount"
            :average-speed="averageSpeed"
            :total-traffic-flow="totalTrafficFlow"
            @time-change="handleTimeChange"
            @time-range-change="handleTimeRangeChange"
            @road-type-change="handleRoadTypeChange"
            @display-change="handleDisplayChange"
            @zoom-change="handleZoomChange"
            @auto-refresh-change="handleAutoRefreshChange"
            @clear-route="handleClearRoute"
            @refresh="loadData"
            @reset="handleReset"
          />
          
          <!-- 拥堵排行 -->
          <CongestionRanking :city-code="cityCode" />
        </el-aside>

        <!-- 主内容区 -->
        <el-main class="main-content">
          <el-row :gutter="20" class="content-row">
            <!-- 地图区域 -->
            <el-col :span="16" class="map-col">
              <el-card class="map-card">
                <div slot="header" class="card-header">
                  <span>地图视图</span>
                  <el-button-group size="small">
                    <el-button
                      :type="displayOptions.heatmap ? 'primary' : ''"
                      @click="toggleHeatmap"
                    >
                      热力图
                    </el-button>
                    <el-button
                      :type="displayOptions.trafficFlow ? 'primary' : ''"
                      @click="toggleTrafficFlow"
                    >
                      流量
                    </el-button>
                  </el-button-group>
                </div>
                <MapContainer
                  :center="mapCenter"
                  :zoom="mapZoom"
                  :roads="filteredRoads"
                  :traffic-data="trafficData"
                  :show-heatmap="displayOptions.heatmap"
                  :route="currentRoute"
                  @map-ready="handleMapReady"
                />
              </el-card>
            </el-col>

            <!-- 右侧可视化区域 -->
            <el-col :span="8" class="visualization-col">
              <TrafficVisualization
                :roads="filteredRoads"
                :current-time="currentTime"
              />
            </el-col>
          </el-row>

          <!-- 时空分析区域 -->
          <el-row :gutter="20" class="content-row">
            <el-col :span="24">
              <SpatialTemporalAnalysis
                :roads="filteredRoads"
                :traffic-data="trafficData"
              />
            </el-col>
          </el-row>
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script>
import MapContainer from './components/MapContainer.vue'
import TrafficVisualization from './components/TrafficVisualization.vue'
import SpatialTemporalAnalysis from './components/SpatialTemporalAnalysis.vue'
import ControlPanel from './components/ControlPanel.vue'
import CongestionRanking from './components/CongestionRanking.vue'
import RoutePanel from './components/RoutePanel.vue'
import CitySelector from './components/CitySelector.vue'
import trafficDataService from './services/trafficDataService'
import dayjs from 'dayjs'

export default {
  name: 'App',
  components: {
    MapContainer,
    TrafficVisualization,
    SpatialTemporalAnalysis,
    ControlPanel,
    CongestionRanking,
    RoutePanel,
    CitySelector
  },
  data() {
    return {
      roads: [],
      trafficData: [],
      currentTime: new Date(),
      currentTimeStr: '',
      mapCenter: [116.397428, 39.90923],
      mapZoom: 13,
      map: null,
      selectedRoadTypes: ['主干道', '次干道', '支路'],
      displayOptions: {
        heatmap: false,
        trafficFlow: true,
        congestion: true
      },
      refreshTimer: null,
      cityCode: 'beijing',
      currentRoute: null,
      autoRefreshEnabled: true,
      autoRefreshInterval: 30000
    }
  },
  computed: {
    filteredRoads() {
      return this.roads.filter(road => 
        this.selectedRoadTypes.includes(road.type)
      )
    },
    congestionCount() {
      return this.trafficData.filter(data => 
        data.status === '拥堵' || data.congestionIndex >= 3
      ).length
    },
    averageSpeed() {
      if (this.trafficData.length === 0) return 0
      const sum = this.trafficData.reduce((acc, data) => acc + data.averageSpeed, 0)
      return Math.floor(sum / this.trafficData.length)
    },
    totalTrafficFlow() {
      return this.trafficData.reduce((acc, data) => acc + data.trafficFlow, 0)
    }
  },
  mounted() {
    this.updateCurrentTime()
    this.loadData()
    
    // 每秒更新当前时间
    setInterval(() => {
      this.updateCurrentTime()
    }, 1000)

    // 自动刷新数据
    this.startAutoRefresh()
  },
  beforeDestroy() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
    }
  },
  methods: {
    updateCurrentTime() {
      this.currentTimeStr = dayjs().format('YYYY-MM-DD HH:mm:ss')
    },

    async loadData() {
      await Promise.all([
        this.loadRoads(),
        this.loadTrafficData()
      ])
    },

    async loadRoads() {
      try {
        this.roads = await trafficDataService.getRoads(this.cityCode)
      } catch (error) {
        console.error('加载道路数据失败:', error)
        this.$message.error('加载道路数据失败')
      }
    },

    async loadTrafficData() {
      try {
        this.trafficData = await trafficDataService.getAllRoadsTrafficData(this.currentTime, this.cityCode)
      } catch (error) {
        console.error('加载交通数据失败:', error)
        this.$message.error('加载交通数据失败')
      }
    },

    handleMapReady(map) {
      this.map = map
    },

    handleTimeChange(time) {
      this.currentTime = time
      this.loadTrafficData()
    },

    handleTimeRangeChange(range) {
      // 根据时间范围调整currentTime
      const now = new Date()
      switch (range) {
        case 'realtime':
          this.currentTime = now
          break
        case '1h':
          this.currentTime = new Date(now.getTime() - 60 * 60 * 1000)
          break
        case '24h':
          this.currentTime = new Date(now.getTime() - 24 * 60 * 60 * 1000)
          break
        case '7d':
          this.currentTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
      }
      this.loadTrafficData()
    },

    handleRoadTypeChange(types) {
      this.selectedRoadTypes = types
    },

    handleDisplayChange(options) {
      this.displayOptions = options
    },

    toggleHeatmap() {
      this.displayOptions.heatmap = !this.displayOptions.heatmap
    },

    toggleTrafficFlow() {
      this.displayOptions.trafficFlow = !this.displayOptions.trafficFlow
    },

    handleReset() {
      this.currentTime = new Date()
      this.selectedRoadTypes = ['主干道', '次干道', '支路']
      this.displayOptions = {
        heatmap: false,
        trafficFlow: true,
        congestion: true
      }
      this.loadData()
    },

    handleCityChange(cityCode) {
      this.cityCode = cityCode
      // 清除当前路线
      this.currentRoute = null
      // 更新地图中心
      trafficDataService.getCityInfo(cityCode).then(cityInfo => {
        this.mapCenter = cityInfo.center
        this.mapZoom = cityInfo.zoom
        this.loadData()
      })
    },

    handleRoutePlanned(route) {
      console.log('App收到路线规划事件:', route)
      this.currentRoute = route
      // 如果显示选项中没有route，自动添加
      if (!this.displayOptions.route) {
        this.displayOptions.route = true
      }
      // 确保地图组件能接收到路线数据
      this.$nextTick(() => {
        console.log('当前路线状态:', this.currentRoute)
      })
    },

    handleClearRoute() {
      this.currentRoute = null
    },

    handleZoomChange(zoom) {
      this.mapZoom = zoom
      if (this.map) {
        this.map.setZoom(zoom)
      }
    },

    handleAutoRefreshChange(options) {
      this.autoRefreshEnabled = options.enabled
      this.autoRefreshInterval = options.interval * 1000
      
      // 重新启动自动刷新
      if (this.refreshTimer) {
        clearInterval(this.refreshTimer)
      }
      if (this.autoRefreshEnabled) {
        this.startAutoRefresh()
      }
    },

    startAutoRefresh() {
      if (this.refreshTimer) {
        clearInterval(this.refreshTimer)
      }
      if (this.autoRefreshEnabled) {
        this.refreshTimer = setInterval(() => {
          this.loadTrafficData()
        }, this.autoRefreshInterval)
      }
    }
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#app {
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.app-container {
  height: 100vh;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 0;
  height: 60px !important;
  display: flex;
  align-items: center;
}

.header-content {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
}

.app-title {
  font-size: 20px;
  font-weight: 600;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-info {
  font-size: 14px;
}

.current-time {
  background: rgba(255, 255, 255, 0.2);
  padding: 5px 15px;
  border-radius: 4px;
}

.main-container {
  height: calc(100vh - 60px);
}

.left-panel {
  background: #f5f7fa;
  padding: 15px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.right-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
  overflow-y: auto;
}

.main-content {
  padding: 20px;
  overflow-y: auto;
  background: #f0f2f5;
}

.content-row {
  margin-bottom: 20px;
}

.map-card,
.visualization-col {
  height: 100%;
}

.map-card {
  min-height: 600px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.map-col {
  height: 600px;
}

.visualization-col {
  height: 600px;
  overflow-y: auto;
}

/* 滚动条样式 */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>
