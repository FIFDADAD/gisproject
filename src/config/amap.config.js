/**
 * 高德地图配置
 * 
 * 使用说明：
 * 1. 访问 https://lbs.amap.com/ 注册账号
 * 2. 进入控制台 -> 应用管理 -> 创建新应用
 * 3. 添加Key，选择Web端(JS API)
 * 4. 将获取的Key替换下面的值
 * 5. 在MapContainer.vue中引入此配置
 */

export default {
  // 高德地图API Key
  key: '0e88f742206557f53d7269a331825545',
  
  // 安全密钥（JS安全密钥）- 如果配置了安全密钥，需要在这里设置
  // 获取方式：高德开放平台 -> 应用管理 -> 安全密钥
  securityJsCode: '3fe8d5759d6bf83bc58ef26c4aa96046', // 如果配置了安全密钥，请填写这里
  
  // API版本
  version: '2.0',
  
  // 需要加载的插件
  plugins: [
    'AMap.Heatmap',      // 热力图
    'AMap.ToolBar',      // 工具条
    'AMap.Scale',        // 比例尺
    'AMap.Geolocation',  // 定位
    'AMap.Marker',       // 标记
    'AMap.Polyline',     // 折线
    'AMap.PlaceSearch',  // 地点搜索
    'AMap.Driving',      // 驾车路线规划
    'AMap.Walking',      // 步行路线规划
    'AMap.CircleMarker'  // 圆形标记
  ],
  
  // 默认地图中心点（北京天安门）
  defaultCenter: [116.397428, 39.90923],
  
  // 默认缩放级别
  defaultZoom: 13
}






