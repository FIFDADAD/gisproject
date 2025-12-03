<template>
  <el-card class="city-selector">
    <div slot="header" class="card-header">
      <span>🌍 城市切换</span>
    </div>

    <div class="cities-grid">
      <div
        v-for="city in cities"
        :key="city.code"
        :class="['city-card', { active: city.code === currentCityCode }]"
        @click="selectCity(city.code)"
      >
        <div class="city-icon">🏙️</div>
        <div class="city-name">{{ city.name }}</div>
        <div class="city-code">{{ city.code }}</div>
      </div>
    </div>

    <!-- 当前城市信息 -->
    <div v-if="activeCity" class="city-info">
      <el-divider></el-divider>
      <div class="info-grid">
        <div class="info-item">
          <span class="label">当前城市</span>
          <span class="value">{{ activeCity.name }}</span>
        </div>
        <div class="info-item">
          <span class="label">中心坐标</span>
          <span class="value">{{ activeCity.center.join(', ') }}</span>
        </div>
        <div class="info-item">
          <span class="label">缩放等级</span>
          <span class="value">{{ activeCity.zoom }}</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<script>
import trafficDataService from '@/services/trafficDataService'

export default {
  name: 'CitySelector',
  props: {
    currentCityCode: {
      type: String,
      default: 'beijing'
    }
  },
  data() {
    return {
      cities: []
    }
  },
  computed: {
    activeCity() {
      return this.cities.find(c => c.code === this.currentCityCode)
    }
  },
  mounted() {
    this.loadCities()
  },
  methods: {
    async loadCities() {
      try {
        this.cities = await trafficDataService.getAllCities()
      } catch (error) {
        console.error('加载城市列表失败:', error)
      }
    },
    selectCity(cityCode) {
      if (this.currentCityCode === cityCode) {
        return // 已经是当前城市，不重复切换
      }
      this.$emit('city-change', cityCode)
    }
  }
}
</script>

<style scoped>
.city-selector {
  margin-bottom: 20px;
  height: 100%;
  overflow-y:auto;
}

.card-header {
  font-weight: 600;
}

.cities-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 12px;
  margin-bottom: 15px;
}

.city-card {
  padding: 16px;
  border: 2px solid #dcdfe6;
  border-radius: 4px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  background: white;
}

.city-card:hover {
  border-color: #409eff;
  box-shadow: 0 2px 12px 0 rgba(64, 158, 255, 0.1);
}

.city-card.active {
  border-color: #409eff;
  background: #f0f9ff;
}

.city-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.city-name {
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.city-code {
  font-size: 12px;
  color: #909399;
}

.city-info {
  margin-top: 15px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.info-item {
  display: flex;
  flex-direction: column;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
}

.info-item .label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.info-item .value {
  font-weight: 600;
  color: #333;
  font-size: 14px;
}
</style>
