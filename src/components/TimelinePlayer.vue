<template>
  <el-card class="timeline-player">
    <div slot="header" class="card-header">
      <span>⏱️ 历史数据回放</span>
    </div>

    <!-- 时间范围选择 -->
    <div class="time-range-picker">
      <el-date-picker
        v-model="dateRange"
        type="datetimerange"
        range-separator="至"
        start-placeholder="开始时间"
        end-placeholder="结束时间"
        format="yyyy-MM-dd HH:mm"
        @change="onDateRangeChange"
      />
    </div>

    <!-- 时间轴和播放控制 -->
    <div v-if="snapshots.length > 0" class="player-controls">
      <el-button
        :icon="isPlaying ? 'el-icon-video-pause' : 'el-icon-video-play'"
        @click="togglePlayback"
        size="small"
      >
        {{ isPlaying ? '暂停' : '播放' }}
      </el-button>

      <!-- 进度条 -->
      <div class="progress-container">
        <el-slider
          v-model="currentSnapshotIndex"
          :min="0"
          :max="snapshots.length - 1"
          @input="onSliderChange"
          :format-tooltip="formatSliderTooltip"
        />
      </div>

      <!-- 时间显示 -->
      <div class="time-display">
        <span>{{ formatTimeDisplay(currentSnapshot.timestamp) }}</span>
      </div>

      <!-- 播放速度 -->
      <el-select v-model="playbackSpeed" size="small" style="width: 80px">
        <el-option label="0.5x" :value="0.5" />
        <el-option label="1x" :value="1" />
        <el-option label="2x" :value="2" />
      </el-select>
    </div>

    <!-- 当前快照数据显示 -->
    <div v-if="currentSnapshot" class="snapshot-data">
      <el-divider></el-divider>
      <div class="data-title">当前时刻交通状态 ({{ snapshots.length }} 个快照)</div>

      <!-- 道路拥堵分布 -->
      <div class="road-status-grid">
        <div
          v-for="road in currentSnapshot.roads"
          :key="road.roadId"
          :class="['road-status-card', `status-${getStatusClass(road.status)}`]"
        >
          <div class="road-name">{{ road.roadName }}</div>
          <div class="road-info">
            <span>拥堵: {{ road.congestionIndex.toFixed(1) }}</span>
            <span>速度: {{ road.averageSpeed }} km/h</span>
          </div>
          <el-tag :type="getStatusType(road.status)" size="small">
            {{ road.status }}
          </el-tag>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <p>选择时间范围加载历史数据</p>
    </div>
  </el-card>
</template>

<script>
import trafficDataService from '@/services/trafficDataService'
import dayjs from 'dayjs'

export default {
  name: 'TimelinePlayer',
  props: {
    cityCode: {
      type: String,
      default: 'beijing'
    }
  },
  data() {
    return {
      dateRange: [
        new Date(Date.now() - 6 * 60 * 60 * 1000),
        new Date()
      ],
      snapshots: [],
      currentSnapshotIndex: 0,
      isPlaying: false,
      playbackSpeed: 1,
      playbackTimer: null,
      loading: false
    }
  },
  computed: {
    currentSnapshot() {
      return this.snapshots[this.currentSnapshotIndex] || null
    }
  },
  methods: {
    async onDateRangeChange() {
      if (!this.dateRange || this.dateRange.length !== 2) return

      this.loading = true
      try {
        const [startTime, endTime] = this.dateRange
        this.snapshots = await trafficDataService.getHistoricalSnapshots(
          startTime,
          endTime,
          30, // 间隔 30 分钟
          this.cityCode
        )
        this.currentSnapshotIndex = 0
        this.$message.success(`加载 ${this.snapshots.length} 个快照`)
      } catch (error) {
        this.$message.error('加载历史数据失败')
        console.error(error)
      } finally {
        this.loading = false
      }
    },
    onSliderChange() {
      if (this.isPlaying) {
        this.togglePlayback()
      }
    },
    togglePlayback() {
      if (this.isPlaying) {
        this.stopPlayback()
      } else {
        this.startPlayback()
      }
    },
    startPlayback() {
      this.isPlaying = true
      const interval = 1000 / this.playbackSpeed // 毫秒
      this.playbackTimer = setInterval(() => {
        if (this.currentSnapshotIndex < this.snapshots.length - 1) {
          this.currentSnapshotIndex++
        } else {
          this.stopPlayback()
        }
      }, interval)
    },
    stopPlayback() {
      this.isPlaying = false
      if (this.playbackTimer) {
        clearInterval(this.playbackTimer)
        this.playbackTimer = null
      }
    },
    formatSliderTooltip(value) {
      if (this.snapshots[value]) {
        return dayjs(this.snapshots[value].timestamp).format('HH:mm')
      }
      return ''
    },
    formatTimeDisplay(date) {
      return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
    },
    getStatusClass(status) {
      return status === '拥堵' ? 'congestion' : status === '缓慢' ? 'slow' : 'smooth'
    },
    getStatusType(status) {
      return status === '拥堵' ? 'danger' : status === '缓慢' ? 'warning' : 'success'
    }
  },
  beforeDestroy() {
    this.stopPlayback()
  }
}
</script>

<style scoped>
.timeline-player {
  margin-bottom: 20px;
}

.card-header {
  font-weight: 600;
}

.time-range-picker {
  margin-bottom: 15px;
}

.time-range-picker /deep/ .el-date-editor {
  width: 100%;
}

.player-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 15px;
}

.progress-container {
  flex: 1;
}

.progress-container /deep/ .el-slider {
  margin: 0;
}

.time-display {
  font-weight: 600;
  min-width: 120px;
  text-align: center;
}

.snapshot-data {
  margin-top: 15px;
}

.data-title {
  font-weight: 600;
  margin-bottom: 10px;
  color: #333;
}

.road-status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
}

.road-status-card {
  padding: 12px;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  background: white;
  transition: all 0.3s;
}

.road-status-card.status-congestion {
  background: #fef0f0;
  border-color: #f56c6c;
}

.road-status-card.status-slow {
  background: #fdf6ec;
  border-color: #e6a23c;
}

.road-status-card.status-smooth {
  background: #f0f9ff;
  border-color: #67c23a;
}

.road-name {
  font-weight: 600;
  margin-bottom: 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.road-info {
  display: flex;
  flex-direction: column;
  font-size: 12px;
  gap: 4px;
  margin-bottom: 8px;
  color: #666;
}

.empty-state {
  text-align: center;
  padding: 30px 10px;
  color: #909399;
}
</style>
