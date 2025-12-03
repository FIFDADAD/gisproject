/**
 * 地点搜索服务
 * 使用高德地图API进行地点搜索
 */

import amapConfig from '@/config/amap.config'

let AMapInstance = null

// 初始化高德地图API
async function initAMap() {
  if (AMapInstance) {
    console.log('✅ 使用已缓存的AMap实例')
    return AMapInstance
  }
  
  try {
    console.log('🔄 开始加载高德地图API...')
    console.log('🔑 API Key:', amapConfig.key ? amapConfig.key.substring(0, 8) + '...' : '未配置')
    console.log('📦 版本:', amapConfig.version)
    
    // 必须在加载API之前设置全局安全密钥配置（高德官方要求）
    if (amapConfig.securityJsCode) {
      window._AMapSecurityConfig = {
        securityJsCode: amapConfig.securityJsCode
      }
      console.log('🔐 设置全局安全密钥:', amapConfig.securityJsCode.substring(0, 8) + '...')
      console.log('🔐 全局配置对象:', window._AMapSecurityConfig)
    } else {
      console.warn('⚠️ 未配置安全密钥，如果出现INVALID_USER_SCODE错误，请在高德控制台配置安全密钥')
    }
    
    const AMapLoader = (await import('@amap/amap-jsapi-loader')).default
    
    const loaderConfig = {
      key: amapConfig.key,
      version: amapConfig.version,
      plugins: ['AMap.PlaceSearch', 'AMap.Driving', 'AMap.Walking', 'AMap.Transfer']
    }
    
    // 如果loader支持securityJsCode，也在这里配置（双重保障）
    if (amapConfig.securityJsCode) {
      loaderConfig.securityJsCode = amapConfig.securityJsCode
    }
    
    AMapInstance = await AMapLoader.load(loaderConfig)
    console.log('✅ 高德地图API加载成功')
    console.log('🔍 PlaceSearch可用:', typeof AMapInstance.PlaceSearch !== 'undefined')
    return AMapInstance
  } catch (error) {
    console.error('❌ 高德地图API加载失败:', error)
    console.error('错误类型:', error.constructor.name)
    console.error('错误消息:', error.message)
    throw error
  }
}

export default {
  // 使用高德地图 PlaceSearch 进行地点搜索（全地图模糊匹配）
  async searchPlace(keyword, city = '') {
    if (!keyword || keyword.trim().length < 1) {
      return Promise.resolve([])
    }

    // 直接使用 PlaceSearch，更稳定可靠
    return this.searchPlaceWithPlaceSearch(keyword, city)
  },

  // 使用 PlaceSearch 进行地点搜索
  async searchPlaceWithPlaceSearch(keyword, city = '') {
    console.log('🔍 开始搜索地点:', keyword)
    
    try {
      const AMap = await initAMap()
      console.log('✅ 高德地图API加载成功')
      
      return new Promise((resolve) => {
        const placeSearch = new AMap.PlaceSearch({
          city: '', // 空字符串表示全国搜索
          citylimit: false, // 不限制城市
          pageSize: 20,
          pageIndex: 1,
          type: '', // 不限制类型
          extensions: 'all'
        })

        console.log('📡 调用高德地图PlaceSearch API，关键词:', keyword)
        
        placeSearch.search(keyword, (status, result) => {
          console.log('📥 PlaceSearch 回调状态:', status)
          console.log('📥 PlaceSearch 回调结果:', result)
          
          if (status === 'complete') {
            console.log('✅ API调用完成')
            if (result && result.poiList && result.poiList.pois && result.poiList.pois.length > 0) {
              console.log('🎯 找到', result.poiList.pois.length, '个POI结果')
              const places = result.poiList.pois.map(poi => {
                let location = [0, 0]
                if (poi.location) {
                  if (typeof poi.location.lng === 'number' && typeof poi.location.lat === 'number') {
                    location = [poi.location.lng, poi.location.lat]
                  } else if (Array.isArray(poi.location)) {
                    location = poi.location
                  } else if (poi.location.getLng && poi.location.getLat) {
                    location = [poi.location.getLng(), poi.location.getLat()]
                  }
                }
                
                return {
                  id: poi.id || `poi_${Date.now()}_${Math.random()}`,
                  name: poi.name || '未知地点',
                  address: poi.address || poi.adname || poi.district || '',
                  location: location,
                  type: poi.type || poi.typecode || '',
                  tel: poi.tel || '',
                  distance: poi.distance || 0,
                  province: poi.pname || '',
                  city: poi.cityname || city,
                  district: poi.adname || ''
                }
              }).filter(place => {
                // 只过滤完全无效的坐标（0,0），允许其他坐标
                const isValid = place.location[0] !== 0 || place.location[1] !== 0
                if (!isValid) {
                  console.warn('⚠️ 过滤无效坐标的地点:', place.name)
                }
                return isValid
              })
              
              console.log('✅ PlaceSearch 解析后的地点列表:', places.length, '个有效结果')
              console.log('📍 地点名称列表:', places.map(p => p.name))
              
              if (places.length > 0) {
                console.log('✅ 返回真实API搜索结果')
                resolve(places)
                return
              } else {
                console.warn('⚠️ 所有结果坐标无效')
              }
            } else {
              console.warn('⚠️ API返回无数据')
              console.warn('结果结构:', {
                hasResult: !!result,
                hasPoiList: !!(result && result.poiList),
                hasPois: !!(result && result.poiList && result.poiList.pois),
                poisLength: result && result.poiList && result.poiList.pois ? result.poiList.pois.length : 0
              })
            }
          } else if (status === 'no_data') {
            console.warn('⚠️ PlaceSearch 状态为no_data - 未找到数据')
            // no_data状态表示API调用成功但没有数据，返回空数组
            resolve([])
            return
          } else if (status === 'error') {
            console.error('❌ PlaceSearch 状态为error')
            console.error('错误信息:', result)
            
            // 如果是安全密钥错误，给出明确提示
            if (result === 'INVALID_USER_SCODE' || result === 'INVALID_USER_KEY') {
              console.error('🔐 安全密钥验证失败！')
              console.error('📝 解决方案：')
              console.error('1. 访问 https://console.amap.com/ 登录高德开放平台')
              console.error('2. 进入"应用管理" -> 选择您的应用')
              console.error('3. 点击"安全密钥" -> 设置JS安全密钥')
              console.error('4. 将安全密钥配置到 src/config/amap.config.js 的 securityJsCode 字段')
              console.error('5. 或者在控制台暂时禁用安全密钥验证（不推荐，仅用于测试）')
              console.error('')
              console.error('⚠️ 当前使用模拟数据作为备选')
            }
            
            // error状态表示API调用失败，使用模拟数据
            console.log('⚠️ API调用失败，使用模拟数据作为备选')
            this.getMockPlaces(keyword).then(mockPlaces => {
              console.log('📦 返回模拟数据，数量:', mockPlaces.length)
              resolve(mockPlaces)
            })
            return
          } else {
            console.warn('⚠️ PlaceSearch 搜索状态异常:', status)
            console.warn('结果:', result)
            // 其他异常状态，使用模拟数据
            console.log('⚠️ API状态异常，使用模拟数据作为备选')
            this.getMockPlaces(keyword).then(mockPlaces => {
              console.log('📦 返回模拟数据，数量:', mockPlaces.length)
              resolve(mockPlaces)
            })
            return
          }
          
          // 如果走到这里，说明API返回了数据但处理失败，使用模拟数据
          console.log('⚠️ API数据处理失败，使用模拟数据作为备选')
          this.getMockPlaces(keyword).then(mockPlaces => {
            console.log('📦 返回模拟数据，数量:', mockPlaces.length)
            resolve(mockPlaces)
          })
        })
      })
    } catch (error) {
      console.error('❌ PlaceSearch API调用异常:', error)
      console.error('错误类型:', error.constructor.name)
      console.error('错误消息:', error.message)
      console.error('错误堆栈:', error.stack)
      console.error('⚠️ API调用失败，使用模拟数据')
      return this.getMockPlaces(keyword)
    }
  },

  // 模拟地点数据（用于测试或API未配置时）
  getMockPlaces(keyword) {
    const mockPlaces = [
      { id: '1', name: '天安门广场', address: '北京市东城区东长安街', location: [116.397428, 39.90923], type: '风景名胜', distance: 0 },
      { id: '2', name: '北京站', address: '北京市东城区毛家湾胡同甲13号', location: [116.427261, 39.903738], type: '交通设施', distance: 0 },
      { id: '3', name: '王府井', address: '北京市东城区王府井大街', location: [116.417588, 39.909229], type: '购物', distance: 0 },
      { id: '4', name: '故宫博物院', address: '北京市东城区景山前街4号', location: [116.397026, 39.918058], type: '风景名胜', distance: 0 },
      { id: '5', name: '颐和园', address: '北京市海淀区新建宫门路19号', location: [116.273179, 39.999551], type: '风景名胜', distance: 0 },
      { id: '6', name: '天坛公园', address: '北京市东城区天坛路甲1号', location: [116.407526, 39.882347], type: '风景名胜', distance: 0 },
      { id: '7', name: '鸟巢', address: '北京市朝阳区国家体育场南路1号', location: [116.397947, 39.993083], type: '体育场馆', distance: 0 },
      { id: '8', name: '水立方', address: '北京市朝阳区天辰东路11号', location: [116.390275, 39.992806], type: '体育场馆', distance: 0 },
      { id: '9', name: '清华大学', address: '北京市海淀区清华园1号', location: [116.326416, 40.003559], type: '教育机构', distance: 0 },
      { id: '10', name: '北京大学', address: '北京市海淀区颐和园路5号', location: [116.310316, 39.992806], type: '教育机构', distance: 0 }
    ]
    
    if (!keyword || keyword.trim().length === 0) {
      return Promise.resolve(mockPlaces.slice(0, 5))
    }
    
    const keywordLower = keyword.toLowerCase()
    // 更灵活的模糊匹配
    const filtered = mockPlaces.filter(place => {
      const nameMatch = place.name.toLowerCase().includes(keywordLower)
      const addressMatch = place.address.toLowerCase().includes(keywordLower)
      const typeMatch = place.type.toLowerCase().includes(keywordLower)
      return nameMatch || addressMatch || typeMatch
    })
    
    // 如果找到匹配的，返回匹配结果；否则返回前5个作为提示
    return Promise.resolve(filtered.length > 0 ? filtered : mockPlaces.slice(0, 5))
  },

  // 路线规划（驾车）- 使用高德地图真实路线规划
  async planDrivingRoute(startLocation, endLocation) {
    try {
      const AMap = await initAMap()
      
      return new Promise((resolve) => {
        const driving = new AMap.Driving({
          map: null,
          panel: null,
          policy: AMap.DrivingPolicy.LEAST_TIME, // 最快路线
          ferry: 1, // 可以使用轮渡
          hideMarkers: true // 隐藏默认标记
        })

        console.log('开始规划驾车路线:', startLocation, '->', endLocation)

        driving.search(
          new AMap.LngLat(startLocation[0], startLocation[1]),
          new AMap.LngLat(endLocation[0], endLocation[1]),
          (status, result) => {
            console.log('路线规划状态:', status)
            console.log('路线规划结果:', result)
            
            if (status === 'complete' && result.routes && result.routes.length > 0) {
              const route = result.routes[0]
              
              // 提取完整路径
              const path = []
              if (route.path && route.path.length > 0) {
                route.path.forEach(point => {
                  if (point && (point.lng !== undefined && point.lat !== undefined)) {
                    path.push([point.lng, point.lat])
                  }
                })
              }
              
              // 提取路段详情
              const routeDetails = []
              if (route.steps && route.steps.length > 0) {
                route.steps.forEach((step, index) => {
                  const stepPath = []
                  if (step.path && step.path.length > 0) {
                    step.path.forEach(p => {
                      if (p && (p.lng !== undefined && p.lat !== undefined)) {
                        stepPath.push([p.lng, p.lat])
                      }
                    })
                  }
                  
                  routeDetails.push({
                    stepIndex: index + 1,
                    instruction: step.instruction || '',
                    road: step.road || '未知道路',
                    distance: step.distance ? (step.distance / 1000).toFixed(2) : '0',
                    time: step.time ? Math.ceil(step.time / 60) : 0,
                    coordinates: stepPath.length > 0 ? stepPath : []
                  })
                })
              }
              
              const routeData = {
                routeId: `R_${Date.now()}`,
                distance: route.distance ? (route.distance / 1000).toFixed(2) : '0',
                time: route.time ? Math.ceil(route.time / 60) : 0,
                tolls: route.tolls || 0,
                tollDistance: route.toll_distance || 0,
                routeDetails: routeDetails,
                path: path.length > 0 ? path : [],
                startLocation,
                endLocation
              }
              
              console.log('路线规划成功，路径点数:', path.length)
              resolve(routeData)
            } else {
              console.warn('路线规划失败，状态:', status)
              // 如果规划失败，使用模拟路线
              this.getMockRoute(startLocation, endLocation).then(mockRoute => {
                resolve(mockRoute)
              })
            }
          }
        )
      })
    } catch (error) {
      console.error('路线规划API调用失败:', error)
      // 返回模拟路线数据
      return this.getMockRoute(startLocation, endLocation)
    }
  },

  // 路线规划（步行）- 使用高德地图真实路线规划
  async planWalkingRoute(startLocation, endLocation) {
    try {
      const AMap = await initAMap()
      
      return new Promise((resolve) => {
        const walking = new AMap.Walking({
          map: null,
          panel: null,
          hideMarkers: true
        })

        console.log('开始规划步行路线:', startLocation, '->', endLocation)

        walking.search(
          new AMap.LngLat(startLocation[0], startLocation[1]),
          new AMap.LngLat(endLocation[0], endLocation[1]),
          (status, result) => {
            console.log('步行路线规划状态:', status)
            console.log('步行路线规划结果:', result)
            
            if (status === 'complete' && result.routes && result.routes.length > 0) {
              const route = result.routes[0]
              
              // 提取完整路径
              const path = []
              if (route.path && route.path.length > 0) {
                route.path.forEach(point => {
                  if (point && (point.lng !== undefined && point.lat !== undefined)) {
                    path.push([point.lng, point.lat])
                  }
                })
              }
              
              // 提取路段详情
              const routeDetails = []
              if (route.steps && route.steps.length > 0) {
                route.steps.forEach((step, index) => {
                  const stepPath = []
                  if (step.path && step.path.length > 0) {
                    step.path.forEach(p => {
                      if (p && (p.lng !== undefined && p.lat !== undefined)) {
                        stepPath.push([p.lng, p.lat])
                      }
                    })
                  }
                  
                  routeDetails.push({
                    stepIndex: index + 1,
                    instruction: step.instruction || '',
                    road: step.road || '未知道路',
                    distance: step.distance ? (step.distance / 1000).toFixed(2) : '0',
                    time: step.time ? Math.ceil(step.time / 60) : 0,
                    coordinates: stepPath.length > 0 ? stepPath : []
                  })
                })
              }
              
              const routeData = {
                routeId: `R_${Date.now()}`,
                distance: route.distance ? (route.distance / 1000).toFixed(2) : '0',
                time: route.time ? Math.ceil(route.time / 60) : 0,
                routeDetails: routeDetails,
                path: path.length > 0 ? path : [],
                startLocation,
                endLocation
              }
              
              console.log('步行路线规划成功，路径点数:', path.length)
              resolve(routeData)
            } else {
              console.warn('步行路线规划失败，状态:', status)
              // 如果规划失败，使用模拟路线
              this.getMockRoute(startLocation, endLocation).then(mockRoute => {
                resolve(mockRoute)
              })
            }
          }
        )
      })
    } catch (error) {
      console.error('步行路线规划API调用失败:', error)
      return this.getMockRoute(startLocation, endLocation)
    }
  },

  // 模拟路线数据（当API不可用时使用）
  getMockRoute(startLocation, endLocation) {
    // 计算两点间的距离（使用更精确的Haversine公式）
    const R = 6371 // 地球半径（公里）
    const dLat = (endLocation[1] - startLocation[1]) * Math.PI / 180
    const dLon = (endLocation[0] - startLocation[0]) * Math.PI / 180
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(startLocation[1] * Math.PI / 180) * Math.cos(endLocation[1] * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    const distance = R * c

    // 生成多个中间点，使路线更平滑
    const numPoints = Math.max(5, Math.ceil(distance * 10)) // 根据距离生成合适的点数
    const path = []
    for (let i = 0; i <= numPoints; i++) {
      const ratio = i / numPoints
      path.push([
        startLocation[0] + (endLocation[0] - startLocation[0]) * ratio,
        startLocation[1] + (endLocation[1] - startLocation[1]) * ratio
      ])
    }

    const routeData = {
      routeId: `R_${Date.now()}`,
      distance: distance.toFixed(2),
      time: Math.ceil(distance * 2), // 假设平均速度30km/h
      routeDetails: [
        {
          stepIndex: 1,
          instruction: '从起点出发，沿道路行驶',
          road: '规划路线',
          distance: distance.toFixed(2),
          time: Math.ceil(distance * 2),
          coordinates: path
        }
      ],
      path: path,
      startLocation,
      endLocation
    }

    
    return Promise.resolve(routeData)
  }
}


