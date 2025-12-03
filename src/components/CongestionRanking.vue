<template>
  <el-card class="ranking-card">
    <div slot="header" class="card-header">
      <span>拥堵路段排行</span>
      <el-button size="mini" @click="loadRanking">刷新</el-button>
    </div>
    <el-table :data="rankingData" size="small" stripe>
      <el-table-column type="index" label="排名" width="60" align="center" />
      <el-table-column prop="roadName" label="道路名称" />
      <el-table-column prop="congestionIndex" label="拥堵指数" width="100" align="center">
        <template slot-scope="scope">
          <el-tag
            :type="getStatusType(scope.row.congestionIndex)"
            size="small"
          >
            {{ scope.row.congestionIndex.toFixed(2) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="80" align="center">
        <template slot-scope="scope">
          <el-tag
            :type="getStatusTagType(scope.row.status)"
            size="small"
          >
            {{ scope.row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="trafficFlow" label="流量(辆/h)" width="100" align="center" />
    </el-table>
  </el-card>
</template>

<script>
import trafficDataService from '@/services/trafficDataService'

export default {
  name: 'CongestionRanking',
  props: {
    cityCode: {
      type: String,
      default: 'beijing'
    }
  },
  data() {
    return {
      rankingData: []
    }
  },
  watch: {
    cityCode() {
      this.loadRanking()
    }
  },
  mounted() {
    this.loadRanking()
    // 每30秒自动刷新
    this.refreshTimer = setInterval(() => {
      this.loadRanking()
    }, 30000)
  },
  beforeDestroy() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
    }
  },
  methods: {
    async loadRanking() {
      try {
        this.rankingData = await trafficDataService.getCongestionRanking(10, this.cityCode)
      } catch (error) {
        console.error('加载拥堵排行失败:', error)
        this.$message.error('加载数据失败')
      }
    },

    getStatusType(index) {
      if (index >= 4) return 'danger'
      if (index >= 3) return 'warning'
      if (index >= 2) return ''
      return 'success'
    },

    getStatusTagType(status) {
      if (status === '拥堵') return 'danger'
      if (status === '缓慢') return 'warning'
      return 'success'
    }
  }
}
</script>

<style scoped>
.ranking-card {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>








