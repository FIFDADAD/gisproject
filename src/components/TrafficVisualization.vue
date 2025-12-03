<template>
  <div class="traffic-visualization">
    <el-card class="chart-card">
      <div slot="header" class="card-header">
        <span>交通流量趋势</span>
        <el-select v-model="selectedRoad" size="small" style="width: 150px" @change="loadTimeSeriesData">
          <el-option label="全部道路" value="all"></el-option>
          <el-option
            v-for="road in roads"
            :key="road.id"
            :label="road.name"
            :value="road.id"
          ></el-option>
        </el-select>
      </div>
      <v-chart :option="trafficFlowOption" style="height: 300px" />
    </el-card>

    <el-card class="chart-card">
      <div slot="header" class="card-header">
        <span>拥堵指数分析</span>
      </div>
      <v-chart :option="congestionOption" style="height: 300px" />
    </el-card>

    <el-card class="chart-card">
      <div slot="header" class="card-header">
        <span>平均车速</span>
      </div>
      <v-chart :option="speedOption" style="height: 300px" />
    </el-card>
  </div>
</template>

<script>
import ECharts from 'vue-echarts'
import 'echarts'
import trafficDataService from '@/services/trafficDataService'
import dayjs from 'dayjs'

export default {
  name: 'TrafficVisualization',
  components: {
    'v-chart': ECharts
  },
  props: {
    roads: {
      type: Array,
      default: () => []
    },
    currentTime: {
      type: Date,
      default: () => new Date()
    }
  },
  data() {
    return {
      selectedRoad: 'all',
      timeSeriesData: [],
      trafficFlowOption: {},
      congestionOption: {},
      speedOption: {}
    }
  },
  mounted() {
    this.loadTimeSeriesData()
  },
  watch: {
    currentTime() {
      this.loadTimeSeriesData()
    }
  },
  methods: {
    async loadTimeSeriesData() {
      const startTime = dayjs(this.currentTime).subtract(24, 'hour').toDate()
      
      try {
        if (this.selectedRoad === 'all') {
          // 加载所有道路的聚合数据
          const allData = await Promise.all(
            this.roads.map(road => 
              trafficDataService.getTimeSeriesData(road.id, startTime, 24)
            )
          )
          
          // 聚合数据
          this.timeSeriesData = this.aggregateData(allData)
        } else {
          this.timeSeriesData = await trafficDataService.getTimeSeriesData(
            this.selectedRoad,
            startTime,
            24
          )
        }
        
        this.updateCharts()
      } catch (error) {
        console.error('加载时间序列数据失败:', error)
        this.$message.error('加载数据失败')
      }
    },

    aggregateData(allData) {
      const aggregated = []
      const hours = 24
      
      for (let i = 0; i < hours; i++) {
        let totalFlow = 0
        let totalCongestion = 0
        let totalSpeed = 0
        let count = 0
        
        allData.forEach(roadData => {
          if (roadData[i]) {
            totalFlow += roadData[i].trafficFlow
            totalCongestion += roadData[i].congestionIndex
            totalSpeed += roadData[i].averageSpeed
            count++
          }
        })
        
        aggregated.push({
          time: allData[0][i].time,
          hour: allData[0][i].hour,
          trafficFlow: Math.floor(totalFlow / count),
          congestionIndex: (totalCongestion / count).toFixed(2),
          averageSpeed: Math.floor(totalSpeed / count)
        })
      }
      
      return aggregated
    },

    updateCharts() {
      const times = this.timeSeriesData.map(d => `${d.hour}:00`)
      const trafficFlows = this.timeSeriesData.map(d => d.trafficFlow)
      const congestionIndexes = this.timeSeriesData.map(d => parseFloat(d.congestionIndex))
      const speeds = this.timeSeriesData.map(d => d.averageSpeed)

      // 交通流量趋势图
      this.trafficFlowOption = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'cross'
          }
        },
        xAxis: {
          type: 'category',
          data: times,
          boundaryGap: false
        },
        yAxis: {
          type: 'value',
          name: '流量(辆/小时)'
        },
        series: [{
          name: '交通流量',
          type: 'line',
          smooth: true,
          data: trafficFlows,
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [{
                offset: 0,
                color: 'rgba(64, 158, 255, 0.3)'
              }, {
                offset: 1,
                color: 'rgba(64, 158, 255, 0.1)'
              }]
            }
          },
          itemStyle: {
            color: '#409EFF'
          }
        }]
      }

      // 拥堵指数分析图
      this.congestionOption = {
        tooltip: {
          trigger: 'axis'
        },
        xAxis: {
          type: 'category',
          data: times
        },
        yAxis: {
          type: 'value',
          name: '拥堵指数',
          min: 0,
          max: 6
        },
        series: [{
          name: '拥堵指数',
          type: 'bar',
          data: congestionIndexes,
          itemStyle: {
            color: function(params) {
              const value = params.value
              if (value >= 4) return '#F56C6C' // 严重拥堵
              if (value >= 3) return '#E6A23C' // 拥堵
              if (value >= 2) return '#F0C78A' // 缓慢
              return '#67C23A' // 畅通
            }
          }
        }]
      }

      // 平均车速图
      this.speedOption = {
        tooltip: {
          trigger: 'axis'
        },
        xAxis: {
          type: 'category',
          data: times
        },
        yAxis: {
          type: 'value',
          name: '速度(km/h)',
          min: 0,
          max: 80
        },
        series: [{
          name: '平均车速',
          type: 'line',
          smooth: true,
          data: speeds,
          itemStyle: {
            color: '#67C23A'
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [{
                offset: 0,
                color: 'rgba(103, 194, 58, 0.3)'
              }, {
                offset: 1,
                color: 'rgba(103, 194, 58, 0.1)'
              }]
            }
          }
        }]
      }
    }
  }
}
</script>

<style scoped>
.traffic-visualization {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.chart-card {
  width: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>

