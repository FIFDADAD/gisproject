<template>
  <div class="spatial-temporal-analysis">
    <el-card class="analysis-card">
      <div slot="header" class="card-header">
        <span>时空分析</span>
        <el-radio-group v-model="analysisType" size="small" @change="handleAnalysisTypeChange">
          <el-radio-button label="temporal">时间分析</el-radio-button>
          <el-radio-button label="spatial">空间分析</el-radio-button>
          <el-radio-button label="correlation">关联分析</el-radio-button>
        </el-radio-group>
      </div>

      <!-- 时间分析 -->
      <div v-if="analysisType === 'temporal'" class="analysis-content">
        <div class="analysis-chart">
          <h4>交通流量时间分布</h4>
          <v-chart :option="temporalOption" style="height: 400px" />
        </div>
        <div class="analysis-insights">
          <h4>分析洞察</h4>
          <ul>
            <li v-for="(insight, index) in temporalInsights" :key="index">
              {{ insight }}
            </li>
          </ul>
        </div>
      </div>

      <!-- 空间分析 -->
      <div v-if="analysisType === 'spatial'" class="analysis-content">
        <div class="analysis-chart">
          <h4>道路拥堵空间分布</h4>
          <v-chart :option="spatialOption" style="height: 400px" />
        </div>
        <div class="analysis-insights">
          <h4>分析洞察</h4>
          <ul>
            <li v-for="(insight, index) in spatialInsights" :key="index">
              {{ insight }}
            </li>
          </ul>
        </div>
      </div>

      <!-- 关联分析 -->
      <div v-if="analysisType === 'correlation'" class="analysis-content">
        <div class="analysis-chart">
          <h4>流量与拥堵关联分析</h4>
          <v-chart :option="correlationOption" style="height: 400px" />
        </div>
        <div class="analysis-insights">
          <h4>分析洞察</h4>
          <ul>
            <li v-for="(insight, index) in correlationInsights" :key="index">
              {{ insight }}
            </li>
          </ul>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script>
import ECharts from 'vue-echarts'
import 'echarts'
import trafficDataService from '@/services/trafficDataService'
import dayjs from 'dayjs'

export default {
  name: 'SpatialTemporalAnalysis',
  components: {
    'v-chart': ECharts
  },
  props: {
    roads: {
      type: Array,
      default: () => []
    },
    trafficData: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      analysisType: 'temporal',
      temporalOption: {},
      spatialOption: {},
      correlationOption: {},
      temporalInsights: [],
      spatialInsights: [],
      correlationInsights: []
    }
  },
  watch: {
    trafficData: {
      handler() {
        this.updateAnalysis()
      },
      deep: true
    },
    analysisType() {
      this.updateAnalysis()
    }
  },
  mounted() {
    this.updateAnalysis()
  },
  methods: {
    async updateAnalysis() {
      if (this.analysisType === 'temporal') {
        await this.updateTemporalAnalysis()
      } else if (this.analysisType === 'spatial') {
        await this.updateSpatialAnalysis()
      } else if (this.analysisType === 'correlation') {
        await this.updateCorrelationAnalysis()
      }
    },

    async updateTemporalAnalysis() {
      const startTime = dayjs().subtract(24, 'hour').toDate()
      const allData = await Promise.all(
        this.roads.map(road => 
          trafficDataService.getTimeSeriesData(road.id, startTime, 24)
        )
      )

      // 按小时聚合
      const hourlyData = {}
      for (let h = 0; h < 24; h++) {
        hourlyData[h] = {
          hour: h,
          totalFlow: 0,
          avgCongestion: 0,
          count: 0
        }
      }

      allData.forEach(roadData => {
        roadData.forEach(data => {
          const hour = data.hour
          hourlyData[hour].totalFlow += data.trafficFlow
          hourlyData[hour].avgCongestion += parseFloat(data.congestionIndex)
          hourlyData[hour].count++
        })
      })

      const hours = Object.keys(hourlyData).map(h => `${h}:00`)
      const flows = Object.values(hourlyData).map(d => Math.floor(d.totalFlow / d.count))
      const congestions = Object.values(hourlyData).map(d => (d.avgCongestion / d.count).toFixed(2))

      this.temporalOption = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'cross'
          }
        },
        legend: {
          data: ['交通流量', '拥堵指数']
        },
        xAxis: {
          type: 'category',
          data: hours
        },
        yAxis: [
          {
            type: 'value',
            name: '交通流量',
            position: 'left'
          },
          {
            type: 'value',
            name: '拥堵指数',
            position: 'right'
          }
        ],
        series: [
          {
            name: '交通流量',
            type: 'line',
            yAxisIndex: 0,
            data: flows,
            smooth: true,
            itemStyle: { color: '#409EFF' }
          },
          {
            name: '拥堵指数',
            type: 'line',
            yAxisIndex: 1,
            data: congestions,
            smooth: true,
            itemStyle: { color: '#F56C6C' }
          }
        ]
      }

      // 生成洞察
      const peakHour = flows.indexOf(Math.max(...flows))
      const peakCongestion = congestions.indexOf(Math.max(...congestions))
      this.temporalInsights = [
        `交通流量高峰时段：${peakHour}:00-${peakHour + 1}:00`,
        `拥堵高峰时段：${peakCongestion}:00-${peakCongestion + 1}:00`,
        `平均交通流量：${Math.floor(flows.reduce((a, b) => a + b, 0) / flows.length)} 辆/小时`,
        `平均拥堵指数：${(congestions.reduce((a, b) => a + parseFloat(b), 0) / congestions.length).toFixed(2)}`
      ]
    },

    async updateSpatialAnalysis() {
      const roadNames = this.roads.map(r => r.name)
      const congestionData = this.trafficData.map(data => {
        const road = this.roads.find(r => r.id === data.roadId)
        return {
          name: road ? road.name : data.roadId,
          value: data.congestionIndex
        }
      })

      this.spatialOption = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow'
          }
        },
        xAxis: {
          type: 'category',
          data: roadNames,
          axisLabel: {
            rotate: 45
          }
        },
        yAxis: {
          type: 'value',
          name: '拥堵指数'
        },
        series: [{
          name: '拥堵指数',
          type: 'bar',
          data: congestionData.map(d => d.value),
          itemStyle: {
            color: function(params) {
              const value = params.value
              if (value >= 4) return '#F56C6C'
              if (value >= 3) return '#E6A23C'
              if (value >= 2) return '#F0C78A'
              return '#67C23A'
            }
          }
        }]
      }

      const sortedData = [...congestionData].sort((a, b) => b.value - a.value)
      this.spatialInsights = [
        `最拥堵路段：${sortedData[0].name}（拥堵指数：${sortedData[0].value.toFixed(2)}）`,
        `最畅通路段：${sortedData[sortedData.length - 1].name}（拥堵指数：${sortedData[sortedData.length - 1].value.toFixed(2)}）`,
        `拥堵路段占比：${(congestionData.filter(d => d.value >= 3).length / congestionData.length * 100).toFixed(1)}%`
      ]
    },

    async updateCorrelationAnalysis() {
      const scatterData = this.trafficData.map(data => [
        data.trafficFlow,
        data.congestionIndex
      ])

      this.correlationOption = {
        tooltip: {
          trigger: 'item',
          formatter: function(params) {
            return `流量: ${params.value[0]}<br/>拥堵指数: ${params.value[1].toFixed(2)}`
          }
        },
        xAxis: {
          type: 'value',
          name: '交通流量（辆/小时）',
          scale: true
        },
        yAxis: {
          type: 'value',
          name: '拥堵指数',
          scale: true
        },
        series: [{
          name: '流量-拥堵关系',
          type: 'scatter',
          data: scatterData,
          symbolSize: function(data) {
            return Math.sqrt(data[0]) / 10
          },
          itemStyle: {
            color: function(params) {
              const value = params.value[1]
              if (value >= 4) return '#F56C6C'
              if (value >= 3) return '#E6A23C'
              if (value >= 2) return '#F0C78A'
              return '#67C23A'
            },
            opacity: 0.6
          }
        }]
      }

      // 计算相关系数（简化版）
      const avgFlow = scatterData.reduce((sum, d) => sum + d[0], 0) / scatterData.length
      const avgCongestion = scatterData.reduce((sum, d) => sum + d[1], 0) / scatterData.length
      
      let numerator = 0
      let denomFlow = 0
      let denomCongestion = 0
      
      scatterData.forEach(d => {
        numerator += (d[0] - avgFlow) * (d[1] - avgCongestion)
        denomFlow += Math.pow(d[0] - avgFlow, 2)
        denomCongestion += Math.pow(d[1] - avgCongestion, 2)
      })
      
      const correlation = numerator / Math.sqrt(denomFlow * denomCongestion)

      this.correlationInsights = [
        `流量与拥堵相关系数：${correlation.toFixed(3)}`,
        correlation > 0.7 ? '流量与拥堵呈强正相关关系' : 
        correlation > 0.3 ? '流量与拥堵呈中等正相关关系' :
        correlation > -0.3 ? '流量与拥堵相关性较弱' :
        '流量与拥堵呈负相关关系',
        `平均流量：${Math.floor(avgFlow)} 辆/小时`,
        `平均拥堵指数：${avgCongestion.toFixed(2)}`
      ]
    },

    handleAnalysisTypeChange(type) {
      this.analysisType = type
    }
  }
}
</script>

<style scoped>
.spatial-temporal-analysis {
  width: 100%;
}

.analysis-card {
  width: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.analysis-content {
  display: flex;
  gap: 20px;
}

.analysis-chart {
  flex: 2;
}

.analysis-insights {
  flex: 1;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 4px;
}

.analysis-insights h4 {
  margin-bottom: 15px;
  color: #303133;
}

.analysis-insights ul {
  list-style: none;
  padding: 0;
}

.analysis-insights li {
  padding: 10px;
  margin-bottom: 10px;
  background: white;
  border-radius: 4px;
  border-left: 3px solid #409EFF;
}
</style>

