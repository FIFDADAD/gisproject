<template>
  <el-card class="data-export">
    <div slot="header" class="card-header">
      <span>📊 数据导出</span>
    </div>

    <!-- 导出配置 -->
    <div class="export-config">
      <!-- 时间范围 -->
      <div class="config-section">
        <label>选择时间范围</label>
        <el-date-picker
          v-model="dateRange"
          type="datetimerange"
          range-separator="至"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          format="yyyy-MM-dd HH:mm"
        />
      </div>

      <!-- 报告类型 -->
      <div class="config-section">
        <label>报告类型</label>
        <el-select v-model="reportType">
          <el-option label="日报" value="daily" />
          <el-option label="周报" value="weekly" />
          <el-option label="月报" value="monthly" />
          <el-option label="自定义" value="custom" />
        </el-select>
      </div>

      <!-- 导出格式 -->
      <div class="config-section">
        <label>导出格式</label>
        <el-select v-model="exportFormat">
          <el-option label="CSV" value="csv" />
          <el-option label="JSON" value="json" />
          <el-option label="PDF (预览)" value="preview" />
        </el-select>
      </div>

      <!-- 导出按钮 -->
      <el-button
        type="primary"
        @click="generateReport"
        :loading="loading"
        icon="el-icon-download"
        block
      >
        生成并导出
      </el-button>
    </div>

    <!-- 报告预览 -->
    <div v-if="report" class="report-preview">
      <el-divider></el-divider>
      <div class="preview-header">
        <h3>📋 {{ reportType === 'daily' ? '日' : reportType === 'weekly' ? '周' : '月' }}报告</h3>
        <el-button
          type="text"
          size="small"
          @click="downloadReport"
        >
          下载 ({{ exportFormat.toUpperCase() }})
        </el-button>
      </div>

      <!-- 摘要统计 -->
      <div class="summary">
        <div class="summary-item">
          <span class="label">总路段数</span>
          <span class="value">{{ report.summary.totalRoads }}</span>
        </div>
        <div class="summary-item">
          <span class="label">拥堵路段</span>
          <span class="value highlight">{{ report.summary.congestionRoads }}</span>
        </div>
        <div class="summary-item">
          <span class="label">平均速度</span>
          <span class="value">{{ report.summary.averageSpeed }} km/h</span>
        </div>
        <div class="summary-item">
          <span class="label">高峰时段</span>
          <span class="value">{{ report.summary.peakHour }}:00</span>
        </div>
        <div class="summary-item">
          <span class="label">总流量</span>
          <span class="value">{{ report.summary.trafficFlow }}</span>
        </div>
      </div>

      <!-- 小时数据表 -->
      <el-divider></el-divider>
      <div class="hourly-data">
        <h4>按小时统计</h4>
        <el-table :data="report.hourlyData" size="small" stripe>
          <el-table-column prop="hour" label="时段" width="60px" />
          <el-table-column prop="avgCongestion" label="拥堵指数">
            <template slot-scope="scope">
              {{ scope.row.avgCongestion.toFixed(2) }}
            </template>
          </el-table-column>
          <el-table-column prop="trafficFlow" label="流量" />
          <el-table-column prop="averageSpeed" label="平均速度(km/h)" />
        </el-table>
      </div>

      <!-- 道路数据表 -->
      <el-divider></el-divider>
      <div class="road-data">
        <h4>道路统计</h4>
        <el-table :data="report.roadData.slice(0, 10)" size="small" stripe max-height="300">
          <el-table-column prop="roadName" label="道路名称" min-width="120px" />
          <el-table-column prop="type" label="类型" width="80px" />
          <el-table-column prop="length" label="长度(km)" width="80px">
            <template slot-scope="scope">
              {{ scope.row.length.toFixed(1) }}
            </template>
          </el-table-column>
          <el-table-column prop="avgCongestion" label="拥堵指数" width="80px">
            <template slot-scope="scope">
              {{ scope.row.avgCongestion.toFixed(2) }}
            </template>
          </el-table-column>
          <el-table-column prop="avgSpeed" label="平均速度" width="80px" />
          <el-table-column prop="totalFlow" label="总流量" width="80px" />
        </el-table>
      </div>

      <!-- 下载选项 -->
      <div class="download-actions">
        <el-button-group>
          <el-button @click="downloadAsCSV" size="small" icon="el-icon-download">
            下载 CSV
          </el-button>
          <el-button @click="downloadAsJSON" size="small" icon="el-icon-download">
            下载 JSON
          </el-button>
          <el-button @click="printReport" size="small" icon="el-icon-printer">
            打印
          </el-button>
        </el-button-group>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <p>选择时间范围生成报告</p>
    </div>
  </el-card>
</template>

<script>
import trafficDataService from '@/services/trafficDataService'

export default {
  name: 'DataExport',
  props: {
    cityCode: {
      type: String,
      default: 'beijing'
    }
  },
  data() {
    return {
      dateRange: [
        new Date(Date.now() - 24 * 60 * 60 * 1000),
        new Date()
      ],
      reportType: 'daily',
      exportFormat: 'csv',
      report: null,
      loading: false
    }
  },
  methods: {
    async generateReport() {
      if (!this.dateRange || this.dateRange.length !== 2) {
        this.$message.warning('请选择时间范围')
        return
      }

      this.loading = true
      try {
        const [startTime, endTime] = this.dateRange
        this.report = await trafficDataService.generateReport(
          startTime,
          endTime,
          this.reportType,
          this.cityCode
        )
        this.$message.success('报告生成成功')
      } catch (error) {
        this.$message.error('报告生成失败')
        console.error(error)
      } finally {
        this.loading = false
      }
    },
    downloadReport() {
      if (this.exportFormat === 'csv') {
        this.downloadAsCSV()
      } else if (this.exportFormat === 'json') {
        this.downloadAsJSON()
      } else {
        this.printReport()
      }
    },
    downloadAsCSV() {
      if (!this.report) return

      const csv = trafficDataService.exportAsCSV(this.report)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `traffic_report_${this.report.reportId}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      this.$message.success('CSV 下载完成')
    },
    downloadAsJSON() {
      if (!this.report) return

      const json = JSON.stringify(this.report, null, 2)
      const blob = new Blob([json], { type: 'application/json;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `traffic_report_${this.report.reportId}.json`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      this.$message.success('JSON 下载完成')
    },
    printReport() {
      window.print()
    }
  }
}
</script>

<style scoped>
.data-export {
  margin-bottom: 20px;
}

.card-header {
  font-weight: 600;
}

.export-config {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr auto;
  gap: 10px;
  margin-bottom: 15px;
}

.config-section {
  display: flex;
  flex-direction: column;
}

.config-section label {
  font-size: 12px;
  margin-bottom: 5px;
  color: #606266;
  font-weight: 600;
}

.config-section /deep/ .el-date-editor,
.config-section /deep/ .el-select {
  width: 100%;
}

.report-preview {
  margin-top: 15px;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.preview-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.summary {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  margin-bottom: 15px;
}

.summary-item {
  padding: 12px;
  background: #f5f7fa;
  border-radius: 4px;
  text-align: center;
}

.summary-item .label {
  display: block;
  font-size: 12px;
  color: #909399;
  margin-bottom: 5px;
}

.summary-item .value {
  display: block;
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.summary-item .value.highlight {
  color: #f56c6c;
}

.hourly-data,
.road-data {
  margin-bottom: 15px;
}

.hourly-data h4,
.road-data h4 {
  margin: 10px 0;
  font-size: 13px;
  font-weight: 600;
  color: #333;
}

.hourly-data /deep/ .el-table,
.road-data /deep/ .el-table {
  font-size: 12px;
}

.download-actions {
  text-align: center;
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.empty-state {
  text-align: center;
  padding: 30px 10px;
  color: #909399;
}

@media print {
  .card-header,
  .download-actions,
  .el-button {
    display: none;
  }
}
</style>
