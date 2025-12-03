<template>
  <el-card class="route-panel">
    <div slot="header" class="card-header">
      <span>🗺️ 路线规划</span>
    </div>

    <!-- 起点搜索 -->
    <div class="search-section">
      <label class="search-label">
        <i class="el-icon-location"></i> 起点
      </label>
      <el-autocomplete
        v-model="startPlaceInput"
        :fetch-suggestions="searchStartPlace"
        placeholder="输入起点地点名称（如：天安门、北京站）"
        :trigger-on-focus="false"
        value-key="name"
        @select="handleStartPlaceSelect"
        @clear="handleStartPlaceClear"
        clearable
        class="search-input"
        prefix-icon="el-icon-search"
        :debounce="300"
        popper-class="place-autocomplete-popper"
      >
        <template slot-scope="{ item }">
          <div class="place-item">
            <div class="place-name">
              <i class="el-icon-location"></i> {{ item.name }}
            </div>
            <div class="place-address">{{ item.address || item.type || '未知地址' }}</div>
          </div>
        </template>
      </el-autocomplete>
      <div v-if="selectedStartPlace" class="selected-place">
        <i class="el-icon-check"></i> {{ selectedStartPlace.name }}
      </div>
    </div>

    <!-- 终点搜索 -->
    <div class="search-section">
      <label class="search-label">
        <i class="el-icon-location-outline"></i> 终点
      </label>
      <el-autocomplete
        v-model="endPlaceInput"
        :fetch-suggestions="searchEndPlace"
        placeholder="输入终点地点名称（如：故宫、王府井）"
        :trigger-on-focus="false"
        value-key="name"
        @select="handleEndPlaceSelect"
        @clear="handleEndPlaceClear"
        clearable
        class="search-input"
        prefix-icon="el-icon-search"
        :debounce="300"
        popper-class="place-autocomplete-popper"
      >
        <template slot-scope="{ item }">
          <div class="place-item">
            <div class="place-name">
              <i class="el-icon-location"></i> {{ item.name }}
            </div>
            <div class="place-address">{{ item.address || item.type || '未知地址' }}</div>
          </div>
        </template>
      </el-autocomplete>
      <div v-if="selectedEndPlace" class="selected-place">
        <i class="el-icon-check"></i> {{ selectedEndPlace.name }}
      </div>
    </div>

    <!-- 路线类型选择 -->
    <div class="route-type-section">
      <label class="search-label">路线类型：</label>
      <el-radio-group v-model="routeType" size="small">
        <el-radio-button label="driving">驾车</el-radio-button>
        <el-radio-button label="walking">步行</el-radio-button>
      </el-radio-group>
    </div>

    <!-- 规划按钮 -->
    <div class="route-actions">
      <el-button
        type="primary"
        @click="planRoute"
        :loading="loading"
        :disabled="!selectedStartPlace || !selectedEndPlace"
        block
      >
        <i class="el-icon-map-location"></i> 规划路线
      </el-button>
    </div>

    <!-- 规划结果 -->
    <div v-if="route && route.routeDetails && route.routeDetails.length > 0" class="route-result">
      <el-divider></el-divider>
      <div class="result-header">
        <span class="title">推荐路线</span>
        <el-tag type="success" size="small">
          {{ routeType === 'driving' ? '驾车' : '步行' }}
        </el-tag>
      </div>

      <!-- 关键指标 -->
      <el-row :gutter="10" class="metrics">
        <el-col :span="12">
          <div class="metric-item">
            <div class="metric-label">
              <i class="el-icon-location"></i> 总距离
            </div>
            <div class="metric-value">{{ parseFloat(route.distance).toFixed(2) }} km</div>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="metric-item">
            <div class="metric-label">
              <i class="el-icon-time"></i> 预计时间
            </div>
            <div class="metric-value">{{ route.time || 0 }} 分钟</div>
          </div>
        </el-col>
      </el-row>

      <!-- 路段详情 -->
      <el-divider></el-divider>
      <div class="route-details">
        <div class="details-header">
          <span>路线详情（共{{ route.routeDetails.length }}段）</span>
        </div>
        <div v-for="(segment, idx) in route.routeDetails" :key="idx" class="segment">
          <span class="step-number">{{ segment.stepIndex || idx + 1 }}</span>
          <div class="segment-content">
            <div class="segment-name-row">
              <span class="segment-name">{{ segment.road || segment.instruction || '未知道路' }}</span>
            </div>
            <div class="segment-info-row">
              <span class="segment-info">
                <i class="el-icon-location"></i> {{ parseFloat(segment.distance).toFixed(2) }} km
              </span>
              <span class="segment-info">
                <i class="el-icon-time"></i> {{ segment.time || 0 }} 分钟
              </span>
            </div>
            <div v-if="segment.instruction" class="segment-instruction">
              {{ segment.instruction }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="!loading" class="empty-state">
      <i class="el-icon-location-outline" style="font-size: 48px; color: #c0c4cc; margin-bottom: 10px;"></i>
      <p>输入起点和终点进行路线规划</p>
      <p style="font-size: 12px; color: #909399; margin-top: 5px;">
        提示：支持地点名称模糊搜索
      </p>
    </div>
    
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <i class="el-icon-loading" style="font-size: 24px; color: #409eff;"></i>
      <p>正在规划路线...</p>
    </div>
  </el-card>
</template>

<script>
import placeSearchService from '@/services/placeSearchService'

export default {
  name: 'RoutePanel',
  props: {
    cityCode: {
      type: String,
      default: 'beijing'
    }
  },
  data() {
    return {
      startPlaceInput: '',
      endPlaceInput: '',
      selectedStartPlace: null,
      selectedEndPlace: null,
      route: null,
      loading: false,
      routeType: 'driving', // driving 或 walking
      searchTimer: null
    }
  },
  watch: {
    cityCode() {
      // 城市切换时重置
      this.startPlaceInput = ''
      this.endPlaceInput = ''
      this.selectedStartPlace = null
      this.selectedEndPlace = null
      this.route = null
    }
  },
  methods: {
    // 搜索起点
    async searchStartPlace(queryString, cb) {
      if (!queryString || queryString.trim().length < 1) {
        cb([])
        return
      }

      console.log('搜索起点:', queryString)
      
      try {
        // 不传city参数，允许全国搜索
        const places = await placeSearchService.searchPlace(queryString.trim(), '')
        console.log('搜索到地点:', places, '数量:', places ? places.length : 0)
        
        if (places && Array.isArray(places) && places.length > 0) {
          console.log('返回', places.length, '个地点给autocomplete')
          cb(places)
        } else {
          console.warn('搜索无结果')
          cb([])
        }
      } catch (error) {
        console.error('搜索起点失败:', error)
        console.error('错误堆栈:', error.stack)
        // 即使出错也尝试返回空数组，让用户继续输入
        cb([])
        this.$message.warning('搜索失败：' + (error.message || '请检查网络连接'))
      }
    },

    // 搜索终点
    async searchEndPlace(queryString, cb) {
      if (!queryString || queryString.trim().length < 1) {
        cb([])
        return
      }

      console.log('=== 搜索终点开始 ===')
      console.log('搜索关键词:', queryString)
      
      try {
        // 不传city参数，允许全国搜索
        const places = await placeSearchService.searchPlace(queryString.trim(), '')
        console.log('搜索到地点:', places)
        console.log('地点数量:', places ? places.length : 0)
        console.log('是否为数组:', Array.isArray(places))
        
        if (places && Array.isArray(places) && places.length > 0) {
          console.log('✅ 返回', places.length, '个地点给autocomplete')
          console.log('地点列表:', places.map(p => p.name))
          // 确保每个地点都有name属性
          const validPlaces = places.filter(p => p && p.name)
          console.log('有效地点数量:', validPlaces.length)
          cb(validPlaces)
        } else {
          console.warn('❌ 搜索无结果或数据格式错误')
          cb([])
        }
      } catch (error) {
        console.error('❌ 搜索终点失败:', error)
        console.error('错误堆栈:', error.stack)
        // 即使出错也尝试返回空数组，让用户继续输入
        cb([])
        this.$message.warning('搜索失败：' + (error.message || '请检查网络连接'))
      }
      console.log('=== 搜索终点结束 ===')
    },

    // 获取城市名称
    getCityName() {
      const cityMap = {
        beijing: '北京',
        shanghai: '上海',
        shenzhen: '深圳'
      }
      return cityMap[this.cityCode] || '北京'
    },

    // 选择起点
    handleStartPlaceSelect(item) {
      console.log('选择起点:', item)
      if (!item || !item.location) {
        this.$message.warning('地点数据不完整，无法选择')
        return
      }
      this.selectedStartPlace = item
      this.startPlaceInput = item.name
      this.route = null
      console.log('起点已选择，坐标:', item.location)
    },

    // 清除起点
    handleStartPlaceClear() {
      this.selectedStartPlace = null
      this.route = null
    },

    // 选择终点
    handleEndPlaceSelect(item) {
      console.log('选择终点:', item)
      if (!item || !item.location) {
        this.$message.warning('地点数据不完整，无法选择')
        return
      }
      this.selectedEndPlace = item
      this.endPlaceInput = item.name
      this.route = null
      console.log('终点已选择，坐标:', item.location)
    },

    // 清除终点
    handleEndPlaceClear() {
      this.selectedEndPlace = null
      this.route = null
    },

    // 规划路线
    async planRoute() {
      if (!this.selectedStartPlace || !this.selectedEndPlace) {
        this.$message.warning('请选择起点和终点')
        return
      }

      if (this.selectedStartPlace.id === this.selectedEndPlace.id) {
        this.$message.warning('起点和终点不能相同')
        return
      }

      this.loading = true
      try {
        const startLocation = this.selectedStartPlace.location
        const endLocation = this.selectedEndPlace.location

        // 验证坐标有效性
        if (!startLocation || !Array.isArray(startLocation) || startLocation.length !== 2) {
          this.$message.error('起点坐标无效')
          this.loading = false
          return
        }
        if (!endLocation || !Array.isArray(endLocation) || endLocation.length !== 2) {
          this.$message.error('终点坐标无效')
          this.loading = false
          return
        }

        console.log('开始路线规划:', {
          start: startLocation,
          end: endLocation,
          type: this.routeType
        })

        let routeResult
        if (this.routeType === 'driving') {
          routeResult = await placeSearchService.planDrivingRoute(startLocation, endLocation)
        } else {
          routeResult = await placeSearchService.planWalkingRoute(startLocation, endLocation)
        }

        console.log('路线规划结果:', routeResult)

        if (routeResult && (routeResult.path || (routeResult.routeDetails && routeResult.routeDetails.length > 0))) {
          this.route = routeResult
          const distance = parseFloat(routeResult.distance || 0).toFixed(2)
          const time = routeResult.time || 0
          this.$message.success(`路线规划完成！距离：${distance}公里，预计时间：${time}分钟`)
          // 发送路线数据到父组件，用于在地图上显示
          this.$emit('route-planned', routeResult)
        } else {
          this.route = null
          this.$message.warning('未找到可行路线，请尝试其他起点和终点')
        }
      } catch (error) {
        this.$message.error('路线规划失败：' + (error.message || '未知错误'))
        console.error('路线规划错误:', error)
        this.route = null
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style scoped>
.route-panel {
  margin-bottom: 20px;
  height: 100%;
  overflow-y: auto;
}

.card-header {
  font-weight: 600;
  font-size: 14px;
}

.search-section {
  margin-bottom: 15px;
}

.search-label {
  display: block;
  font-size: 13px;
  color: #606266;
  font-weight: 500;
  margin-bottom: 8px;
}

.search-label i {
  margin-right: 5px;
  color: #409eff;
}

.search-input {
  width: 100%;
}

.place-item {
  padding: 5px 0;
}

.place-name {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.place-address {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.selected-place {
  margin-top: 8px;
  padding: 8px;
  background: #f0f9ff;
  border-radius: 4px;
  font-size: 13px;
  color: #409eff;
  border: 1px solid #b3d8ff;
}

.selected-place i {
  margin-right: 5px;
}

.route-type-section {
  margin-bottom: 15px;
}

.route-actions {
  margin-bottom: 10px;
}

.route-result {
  margin-top: 15px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.title {
  font-weight: 600;
  color: #333;
}

.metrics {
  margin-bottom: 15px;
}

.metric-item {
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
  text-align: center;
}

.metric-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 5px;
}

.metric-value {
  font-size: 16px;
  font-weight: bold;
  color: #333;
}

.route-details {
  background: #f9f9f9;
  border-radius: 4px;
  padding: 15px;
}

.details-header {
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  font-size: 14px;
}

.segment {
  display: flex;
  align-items: flex-start;
  padding: 12px;
  margin-bottom: 10px;
  background: white;
  border-radius: 4px;
  border-left: 4px solid #409eff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.segment:last-child {
  margin-bottom: 0;
}

.step-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  background: #409eff;
  color: white;
  border-radius: 50%;
  font-size: 13px;
  font-weight: bold;
  margin-right: 12px;
  flex-shrink: 0;
}

.segment-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.segment-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.segment-name {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
  flex: 1;
}

.segment-info-row {
  display: flex;
  gap: 16px;
  align-items: center;
}

.segment-info {
  font-size: 12px;
  color: #909399;
  display: flex;
  align-items: center;
  gap: 4px;
}

.segment-info i {
  font-size: 14px;
}

.segment-instruction {
  font-size: 12px;
  color: #606266;
  margin-top: 4px;
  padding: 6px;
  background: #f5f7fa;
  border-radius: 3px;
}

.empty-state {
  text-align: center;
  padding: 30px 10px;
  color: #909399;
}

.loading-state {
  text-align: center;
  padding: 30px 10px;
  color: #409eff;
}

.loading-state p {
  margin-top: 10px;
  font-size: 14px;
}
</style>
