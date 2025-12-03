<template>
  <el-card class="control-panel">
    <div slot="header" class="panel-header">
      <span>控制面板</span>
    </div>
    
    <div class="control-section">
      <div class="control-item">
        <label>时间选择：</label>
        <el-date-picker
          v-model="selectedTime"
          type="datetime"
          placeholder="选择时间"
          format="yyyy-MM-dd HH:mm"
          value-format="yyyy-MM-dd HH:mm:ss"
          @change="handleTimeChange"
        />
      </div>

      <div class="control-item">
        <label>时间范围：</label>
        <el-select v-model="timeRange" size="small" @change="handleTimeRangeChange">
          <el-option label="实时" value="realtime"></el-option>
          <el-option label="最近1小时" value="1h"></el-option>
          <el-option label="最近24小时" value="24h"></el-option>
          <el-option label="最近7天" value="7d"></el-option>
        </el-select>
      </div>

      <div class="control-item">
        <label>道路类型：</label>
        <el-checkbox-group v-model="selectedRoadTypes" @change="handleRoadTypeChange">
          <el-checkbox label="主干道">主干道</el-checkbox>
          <el-checkbox label="次干道">次干道</el-checkbox>
          <el-checkbox label="支路">支路</el-checkbox>
        </el-checkbox-group>
      </div>

      <div class="control-item">
        <label>显示选项：</label>
        <el-checkbox-group v-model="displayOptions" @change="handleDisplayChange">
          <el-checkbox label="heatmap">热力图</el-checkbox>
          <el-checkbox label="trafficFlow">交通流量</el-checkbox>
          <el-checkbox label="congestion">拥堵状态</el-checkbox>
          <el-checkbox label="route">规划路线</el-checkbox>
        </el-checkbox-group>
      </div>

      <div class="control-item">
        <label>地图缩放：</label>
        <el-slider
          v-model="mapZoom"
          :min="10"
          :max="18"
          :step="1"
          show-input
          @change="handleZoomChange"
        />
      </div>

      <div class="control-item">
        <label>自动刷新：</label>
        <el-switch
          v-model="autoRefresh"
          active-text="开启"
          inactive-text="关闭"
          @change="handleAutoRefreshChange"
        />
        <span v-if="autoRefresh" class="refresh-interval">
          间隔：{{ refreshInterval }}秒
        </span>
      </div>

      <div class="control-item">
        <label>刷新间隔（秒）：</label>
        <el-slider
          v-model="refreshInterval"
          :min="10"
          :max="300"
          :step="10"
          show-input
          :disabled="!autoRefresh"
        />
      </div>

      <div class="control-item">
        <el-button type="primary" size="small" @click="handleRefresh" :loading="refreshing">
          <i class="el-icon-refresh"></i> 刷新数据
        </el-button>
        <el-button size="small" @click="handleReset">
          <i class="el-icon-refresh-left"></i> 重置
        </el-button>
        <el-button size="small" @click="handleClearRoute">
          <i class="el-icon-delete"></i> 清除路线
        </el-button>
      </div>
    </div>

    <el-divider></el-divider>

    <div class="stats-section">
      <h4>实时统计</h4>
      <div class="stats-grid">
        <div class="stat-item">
          <div class="stat-label">总道路数</div>
          <div class="stat-value">{{ totalRoads }}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">拥堵路段</div>
          <div class="stat-value" style="color: #F56C6C">{{ congestionCount }}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">平均车速</div>
          <div class="stat-value" style="color: #67C23A">{{ averageSpeed }} km/h</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">总流量</div>
          <div class="stat-value">{{ totalTrafficFlow }}</div>
        </div>
      </div>
    </div>
  </el-card>
</template>

<script>
export default {
  name: 'ControlPanel',
  props: {
    cityCode: {
      type: String,
      default: 'beijing'
    },
    totalRoads: {
      type: Number,
      default: 0
    },
    congestionCount: {
      type: Number,
      default: 0
    },
    averageSpeed: {
      type: Number,
      default: 0
    },
    totalTrafficFlow: {
      type: Number,
      default: 0
    }
  },
  data() {
    return {
      selectedTime: new Date(),
      timeRange: 'realtime',
      selectedRoadTypes: ['主干道', '次干道', '支路'],
      displayOptions: ['trafficFlow', 'congestion'],
      mapZoom: 13,
      autoRefresh: true,
      refreshInterval: 30,
      refreshing: false
    }
  },
  watch: {
    cityCode() {
      // 城市切换时重置部分选项
      this.selectedTime = new Date()
      this.timeRange = 'realtime'
    }
  },
  methods: {
    handleTimeChange(time) {
      this.$emit('time-change', new Date(time))
    },

    handleTimeRangeChange(range) {
      this.$emit('time-range-change', range)
    },

    handleRoadTypeChange(types) {
      this.$emit('road-type-change', types)
    },

    handleDisplayChange(options) {
      this.$emit('display-change', {
        heatmap: options.includes('heatmap'),
        trafficFlow: options.includes('trafficFlow'),
        congestion: options.includes('congestion')
      })
    },

    handleRefresh() {
      this.$emit('refresh')
    },

    handleReset() {
      this.selectedTime = new Date()
      this.timeRange = 'realtime'
      this.selectedRoadTypes = ['主干道', '次干道', '支路']
      this.displayOptions = ['trafficFlow', 'congestion']
      this.mapZoom = 13
      this.autoRefresh = true
      this.refreshInterval = 30
      this.$emit('reset')
    },

    handleZoomChange(zoom) {
      this.$emit('zoom-change', zoom)
    },

    handleAutoRefreshChange(enabled) {
      this.$emit('auto-refresh-change', {
        enabled,
        interval: this.refreshInterval
      })
    },

    handleClearRoute() {
      this.$emit('clear-route')
    }
  }
}
</script>

<style scoped>
.control-panel {
  height: 100%;
  overflow-y: auto;
}

.panel-header {
  font-weight: bold;
  font-size: 16px;
}

.control-section {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.control-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-item label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.stats-section {
  margin-top: 20px;
}

.stats-section h4 {
  margin-bottom: 15px;
  color: #303133;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
}

.stat-item {
  padding: 15px;
  background: #f5f7fa;
  border-radius: 4px;
  text-align: center;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}
</style>



