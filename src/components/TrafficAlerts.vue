<template>
  <el-card class="alerts-panel">
    <div slot="header" class="card-header">
      <span>🚨 实时告警</span>
      <el-badge :value="alerts.length" class="badge" />
      <el-button
        size="small"
        @click="refreshAlerts"
        :loading="loading"
      >
        刷新
      </el-button>
    </div>

    <!-- 告警阈值设置 -->
    <div class="alert-settings">
      <span>告警阈值:</span>
      <el-slider
        v-model="congestionThreshold"
        :min="1"
        :max="5"
        :step="0.5"
        :format-tooltip="formatTooltip"
        @change="onThresholdChange"
      />
      <span>{{ congestionThreshold }}</span>
    </div>

    <!-- 告警列表 -->
    <div v-if="alerts.length > 0" class="alerts-list">
      <div
        v-for="alert in alerts"
        :key="alert.alertId"
        :class="['alert-item', `severity-${alert.severity}`]"
      >
        <div class="alert-icon">
          <i class="el-icon-warning"></i>
        </div>
        <div class="alert-content">
          <div class="alert-title">{{ alert.roadName }}</div>
          <div class="alert-message">{{ alert.message }}</div>
          <div class="alert-time">{{ formatTime(alert.timestamp) }}</div>
        </div>
        <div class="alert-severity">
          <el-tag :type="alert.severity === '严重' ? 'danger' : 'warning'">
            {{ alert.severity }}
          </el-tag>
        </div>
        <el-button
          type="text"
          size="small"
          @click="dismissAlert(alert.alertId)"
        >
          关闭
        </el-button>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <p>暂无告警信息</p>
    </div>

    <!-- 告警历史 -->
    <el-divider v-if="dismissedAlerts.length > 0"></el-divider>
    <div v-if="dismissedAlerts.length > 0" class="dismissed-section">
      <div class="section-title">已忽略的告警 ({{ dismissedAlerts.length }})</div>
      <div v-for="alert in dismissedAlerts" :key="alert.alertId" class="dismissed-item">
        <span class="road-name">{{ alert.roadName }}</span>
        <span class="alert-time">{{ formatTime(alert.timestamp) }}</span>
      </div>
    </div>
  </el-card>
</template>

<script>
import trafficDataService from '@/services/trafficDataService'
import dayjs from 'dayjs'

export default {
  name: 'TrafficAlerts',
  props: {
    cityCode: {
      type: String,
      default: 'beijing'
    }
  },
  data() {
    return {
      alerts: [],
      dismissedAlerts: [],
      congestionThreshold: 3.5,
      loading: false,
      refreshTimer: null
    }
  },
  mounted() {
    this.refreshAlerts()
    // 每 30 秒自动刷新一次告警
    this.refreshTimer = setInterval(() => {
      this.refreshAlerts()
    }, 30000)
  },
  beforeDestroy() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
    }
  },
  methods: {
    async refreshAlerts() {
      this.loading = true
      try {
        this.alerts = await trafficDataService.getTrafficAlerts(
          this.cityCode,
          this.congestionThreshold
        )
      } catch (error) {
        console.error('加载告警失败:', error)
      } finally {
        this.loading = false
      }
    },
    onThresholdChange() {
      this.alerts = []
      this.dismissedAlerts = []
      this.refreshAlerts()
    },
    dismissAlert(alertId) {
      const alert = this.alerts.find(a => a.alertId === alertId)
      if (alert) {
        this.dismissedAlerts.push(alert)
        this.alerts = this.alerts.filter(a => a.alertId !== alertId)
      }
    },
    formatTime(date) {
      return dayjs(date).format('HH:mm:ss')
    },
    formatTooltip(value) {
      return `${value}`
    }
  }
}
</script>

<style scoped>
.alerts-panel {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
}

.badge {
  margin: 0 10px;
}

.alert-settings {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 15px;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
}

.alert-settings /deep/ .el-slider {
  flex: 1;
}

.alerts-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.alert-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border-left: 4px solid #ccc;
  background: #f9f9f9;
  border-radius: 4px;
  transition: all 0.3s;
}

.alert-item.severity-严重 {
  border-left-color: #f56c6c;
  background: #fef0f0;
}

.alert-item.severity-中等 {
  border-left-color: #e6a23c;
  background: #fdf6ec;
}

.alert-icon {
  font-size: 20px;
  color: #f56c6c;
  margin-right: 12px;
  flex-shrink: 0;
}

.alert-content {
  flex: 1;
}

.alert-title {
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.alert-message {
  font-size: 12px;
  color: #666;
  margin-bottom: 2px;
}

.alert-time {
  font-size: 11px;
  color: #999;
}

.alert-severity {
  margin-right: 10px;
}

.empty-state {
  text-align: center;
  padding: 30px 10px;
  color: #909399;
}

.dismissed-section {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #eee;
}

.section-title {
  font-weight: 600;
  font-size: 12px;
  color: #909399;
  margin-bottom: 10px;
}

.dismissed-item {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  padding: 5px 0;
  color: #999;
}

.road-name {
  font-weight: 500;
}
</style>
