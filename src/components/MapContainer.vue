<template>
  <div id="map-container" class="map-container"></div>
</template>

<script>
import AMapLoader from '@amap/amap-jsapi-loader'
import amapConfig from '@/config/amap.config'

export default {
  name: 'MapContainer',
  props: {
    center: {
      type: Array,
      default: () => [116.397428, 39.90923]
    },
    zoom: {
      type: Number,
      default: 13
    },
    roads: {
      type: Array,
      default: () => []
    },
    trafficData: {
      type: Array,
      default: () => []
    },
    showHeatmap: {
      type: Boolean,
      default: false
    },
    route: {
      type: Object,
      default: null
    },
    plannedRoute: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      map: null,
      AMap: null,
      markers: [],
      polylines: [],
      routePolyline: null,
      routeMarkers: [],
      heatmap: null
    }
  },
  watch: {
    roads: {
      handler() {
        this.updateRoads()
      },
      deep: true
    },
    trafficData: {
      handler() {
        this.updateTrafficData()
      },
      deep: true
    },
    showHeatmap(val) {
      if (val) this.showHeatmapLayer()
      else this.hideHeatmapLayer()
    },
    center: {
      handler() {
        if (this.map) this.map.setCenter(this.center)
      },
      deep: true
    },
    zoom: {
      handler() {
        if (this.map) this.map.setZoom(this.zoom)
      }
    },
    route: {
      handler(newRoute) {
        if (newRoute && newRoute.routeDetails && newRoute.routeDetails.length > 0) {
          this.$nextTick(() => this.drawRoute(newRoute))
        } else {
          this.clearRoute()
        }
      },
      deep: true,
      immediate: true
    },
    plannedRoute: {
      handler(newRoute) {
        if (newRoute && newRoute.routeDetails && newRoute.routeDetails.length > 0) {
          this.$nextTick(() => this.drawRoute(newRoute))
        } else {
          this.clearRoute()
        }
      },
      deep: true,
      immediate: true
    }
  },
  mounted() {
    this.initMap()
  },
  beforeDestroy() {
    if (this.map) this.map.destroy()
  },
  methods: {
    async initMap() {
      if (!amapConfig.key || amapConfig.key === 'your-amap-key') {
        const msg = '未配置高德地图Key：请在 `src/config/amap.config.js` 中将 `key` 替换为你的高德 Web API Key'
        try {
          this.$message && this.$message.error(msg)
        } catch (e) {
          /* noop */
        }
        console.error(msg)
        return
      }

      try {
        this.AMap = await AMapLoader.load({
          key: amapConfig.key,
          version: amapConfig.version,
          plugins: [...(amapConfig.plugins || []), 'AMap.CircleMarker']
        })

        this.map = new this.AMap.Map('map-container', {
          viewMode: '3D',
          zoom: this.zoom,
          center: this.center,
          mapStyle: 'amap://styles/normal'
        })

        this.map.addControl(new this.AMap.ToolBar())
        this.map.addControl(new this.AMap.Scale())

        this.$emit('map-ready', this.map)
        this.updateRoads()
        this.updateTrafficData()
      } catch (error) {
        console.error('地图加载失败:', error)
        try {
          this.$message && this.$message.error('地图加载失败，请检查网络连接')
        } catch (e) {
          /* noop */
        }
      }
    },

    updateRoads() {
      if (!this.map || !this.AMap || !this.roads.length) return

      this.polylines.forEach(polyline => this.map.remove(polyline))
      this.polylines = []

      this.roads.forEach(road => {
        const polyline = new this.AMap.Polyline({
          path: road.coordinates,
          strokeColor: '#3366FF',
          strokeWeight: 4,
          strokeOpacity: 0.8
        })
        polyline.setMap(this.map)
        this.polylines.push(polyline)

        if (road.coordinates && road.coordinates.length > 0) {
          const midIndex = Math.floor(road.coordinates.length / 2)
          const label = new this.AMap.Text({
            text: road.name,
            position: road.coordinates[midIndex],
            offset: new this.AMap.Pixel(0, -10),
            style: {
              fontSize: '12px',
              color: '#333',
              backgroundColor: 'rgba(255,255,255,0.8)',
              padding: '2px 4px',
              borderRadius: '2px'
            }
          })
          label.setMap(this.map)
        }
      })
    },

    updateTrafficData() {
      if (!this.map || !this.trafficData) return

      this.markers.forEach(m => this.map.remove(m))
      this.markers = []

      this.trafficData.forEach(data => {
        const road = this.roads.find(r => r.id === data.roadId)
        if (!road) return

        const polyline = this.polylines.find(p => {
          try {
            const path = p.getPath()
            return path.some(point => road.coordinates.some(coord => Math.abs(point.lng - coord[0]) < 0.001 && Math.abs(point.lat - coord[1]) < 0.001))
          } catch (e) {
            return false
          }
        })

        if (polyline) {
          let color = '#00FF00'
          if (data.status === '拥堵') color = '#FF0000'
          else if (data.status === '缓慢') color = '#FFA500'
          polyline.setOptions({ strokeColor: color })
        }
      })
    },

    showHeatmapLayer() {
      if (!this.map || !this.AMap || !this.trafficData || this.trafficData.length === 0) return

      const heatmapData = this.trafficData.map(d => {
        const road = this.roads.find(r => r.id === d.roadId)
        if (road && road.coordinates && road.coordinates.length > 0) {
          const mid = Math.floor(road.coordinates.length / 2)
          return { lng: road.coordinates[mid][0], lat: road.coordinates[mid][1], count: (d.trafficFlow || 0) / 10 }
        }
        return null
      }).filter(Boolean)

      if (heatmapData.length > 0) {
        this.heatmap = new this.AMap.Heatmap(this.map, { radius: 25, opacity: [0, 0.8] })
        this.heatmap.setDataSet({ data: heatmapData, max: 200 })
      }
    },

    hideHeatmapLayer() {
      if (this.heatmap) {
        this.heatmap.setMap(null)
        this.heatmap = null
      }
    },

    drawRoute(route) {
      console.log('开始绘制路线:', route)
      if (!this.map || !this.AMap) {
        console.warn('地图未初始化，无法绘制路线')
        return
      }

      if (!route) {
        console.warn('路线数据无效:', route)
        return
      }

      this.clearRoute()

      let routePath = []
      
      // 优先使用完整的path路径（全图路线规划）
      if (route.path && route.path.length > 0) {
        // 确保路径点是有效的坐标数组
        routePath = route.path.filter(point => 
          Array.isArray(point) && 
          point.length === 2 && 
          typeof point[0] === 'number' && 
          typeof point[1] === 'number' &&
          !isNaN(point[0]) && 
          !isNaN(point[1])
        )
        console.log('使用完整路径，共', routePath.length, '个有效点')
      } 
      // 否则使用routeDetails中的coordinates拼接
      else if (route.routeDetails && route.routeDetails.length > 0) {
        route.routeDetails.forEach((segment, idx) => {
          if (segment.coordinates && segment.coordinates.length > 0) {
            // 如果不是第一段，检查是否需要连接点
            if (idx > 0 && routePath.length > 0) {
              const lastPoint = routePath[routePath.length - 1]
              const firstPoint = segment.coordinates[0]
              // 计算两点距离（粗略）
              const distance = Math.sqrt(
                Math.pow(lastPoint[0] - firstPoint[0], 2) + 
                Math.pow(lastPoint[1] - firstPoint[1], 2)
              )
              // 如果距离较远，添加中间连接点
              if (distance > 0.01) {
                routePath.push([
                  (lastPoint[0] + firstPoint[0]) / 2,
                  (lastPoint[1] + firstPoint[1]) / 2
                ])
              }
            }
            routePath.push(...segment.coordinates)
          } else {
            // 兼容旧版本：通过roadId查找道路
            const road = this.roads.find(r => r.id === segment.roadId)
            if (road && road.coordinates && road.coordinates.length > 0) {
              if (idx > 0 && routePath.length > 0) {
                const lastPoint = routePath[routePath.length - 1]
                const firstPoint = road.coordinates[0]
                const distance = Math.sqrt(
                  Math.pow(lastPoint[0] - firstPoint[0], 2) + 
                  Math.pow(lastPoint[1] - firstPoint[1], 2)
                )
                if (distance > 0.01) {
                  routePath.push([
                    (lastPoint[0] + firstPoint[0]) / 2,
                    (lastPoint[1] + firstPoint[1]) / 2
                  ])
                }
              }
              routePath.push(...road.coordinates)
            } else {
              console.warn(`未找到道路 ${segment.roadId} 或无坐标`)
            }
          }
        })
      }
      // 如果都没有，使用startLocation和endLocation生成直线
      else if (route.startLocation && route.endLocation) {
        routePath = [route.startLocation, route.endLocation]
        console.log('使用起点终点生成直线路径')
      }

      if (routePath.length === 0) {
        console.warn('路线路径为空，无法绘制')
        return
      }
      
      console.log('路线路径点数量:', routePath.length)

      // 绘制路线
      try {
        this.routePolyline = new this.AMap.Polyline({
          path: routePath,
          strokeColor: '#FF6B6B',
          strokeWeight: 6,
          strokeOpacity: 0.9,
          strokeStyle: 'solid',
          lineJoin: 'round',
          lineCap: 'round',
          zIndex: 100 // 确保路线在最上层
        })
        this.routePolyline.setMap(this.map)
        console.log('路线已绘制到地图')
      } catch (error) {
        console.error('绘制路线失败:', error)
        return
      }

      // 添加起点和终点标记（使用route中的位置信息，如果没有则使用路径的首尾点）
      const startPos = route.startLocation || routePath[0]
      const endPos = route.endLocation || routePath[routePath.length - 1]

      if (startPos) {
        const startMarker = new this.AMap.CircleMarker({
          center: startPos,
          radius: 10,
          fillColor: '#67C23A',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2
        })
        startMarker.setMap(this.map)
        this.routeMarkers.push(startMarker)

        const startLabel = new this.AMap.Text({
          text: '起点',
          position: startPos,
          offset: new this.AMap.Pixel(0, -20),
          style: {
            fontSize: '12px',
            color: '#67C23A',
            backgroundColor: 'rgba(255,255,255,0.95)',
            padding: '4px 8px',
            borderRadius: '4px',
            border: '1px solid #67C23A',
            fontWeight: 'bold'
          }
        })
        startLabel.setMap(this.map)
        this.routeMarkers.push(startLabel)
      }

      if (endPos) {
        const endMarker = new this.AMap.CircleMarker({
          center: endPos,
          radius: 10,
          fillColor: '#F56C6C',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2
        })
        endMarker.setMap(this.map)
        this.routeMarkers.push(endMarker)

        const endLabel = new this.AMap.Text({
          text: '终点',
          position: endPos,
          offset: new this.AMap.Pixel(0, -20),
          style: {
            fontSize: '12px',
            color: '#F56C6C',
            backgroundColor: 'rgba(255,255,255,0.95)',
            padding: '4px 8px',
            borderRadius: '4px',
            border: '1px solid #F56C6C',
            fontWeight: 'bold'
          }
        })
        endLabel.setMap(this.map)
        this.routeMarkers.push(endLabel)
      }

      // 调整地图视野以显示完整路线
      if (routePath.length > 1) {
        this.$nextTick(() => {
          try {
            this.map.setFitView([this.routePolyline], false, [80, 80, 80, 80])
            console.log('地图视野已调整')
          } catch (e) {
            console.warn('调整地图视野失败:', e)
            // 如果setFitView失败，至少移动到路线中心
            if (routePath.length > 0) {
              const centerLng = routePath.reduce((sum, p) => sum + p[0], 0) / routePath.length
              const centerLat = routePath.reduce((sum, p) => sum + p[1], 0) / routePath.length
              this.map.setCenter([centerLng, centerLat])
              this.map.setZoom(13)
            }
          }
        })
      }
      
      console.log('路线绘制完成')
    },

    clearRoute() {
      if (this.routePolyline) {
        this.map.remove(this.routePolyline)
        this.routePolyline = null
      }
      this.routeMarkers.forEach(m => this.map.remove(m))
      this.routeMarkers = []
    }
  }
}
</script>

<style scoped>
.map-container {
  width: 100%;
  height: 100%;
  min-height: 600px;
}
</style>
