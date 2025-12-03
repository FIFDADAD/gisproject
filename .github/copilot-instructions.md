# 城市道路交通时空信息服务平台 - AI 编程代理指南

本文档为 AI 编程代理提供关于本项目的核心架构、关键模式、工作流和集成点的指导。

## 项目概览

**城市道路交通时空信息服务平台**是一个基于 Vue 2 + 高德地图 + ECharts 的实时交通管理系统，集成了 5 大核心功能：路线规划、实时告警、历史回放、数据导出和多城市支持。

- **框架**：Vue 2.6 + Element UI 2.15
- **地图**：高德 JSAPI 2.0 (@amap/amap-jsapi-loader)
- **可视化**：ECharts 5.4 + vue-echarts 6.6
- **数据**：Mock 服务（`src/services/trafficDataService.js`）
- **时间处理**：dayjs 1.11

## 关键架构决策

### 1. 分层服务架构

```
src/
├── services/trafficDataService.js    # 唯一数据源（核心）
│   ├── getRoads(cityCode)            # 基础数据
│   ├── getAllRoadsTrafficData(time, cityCode)
│   ├── planRoute(startRoadId, endRoadId)  # 路线规划
│   ├── getTrafficAlerts(cityCode, threshold)  # 告警
│   ├── getHistoricalSnapshots(startTime, endTime)  # 回放
│   ├── generateReport(startTime, endTime, type, cityCode)  # 导出
│   └── getCityInfo(cityCode)         # 城市支持
├── components/
│   ├── MapContainer.vue              # 地图渲染核心
│   ├── ControlPanel.vue              # 原生控制面板
│   ├── TrafficVisualization.vue      # 原生可视化
│   ├── RoutePanel.vue                # 【新】路线规划 UI
│   ├── TrafficAlerts.vue             # 【新】告警组件
│   ├── TimelinePlayer.vue            # 【新】历史回放
│   ├── DataExport.vue                # 【新】数据导出
│   └── CitySelector.vue              # 【新】城市切换
└── App.vue                           # 主容器（协调所有组件）
```

**设计理由**：
- 所有数据查询都经过 `trafficDataService` 确保一致性和可测试性
- 组件通过事件（emit）向 App 报告用户操作
- App 维护全局状态（当前城市、时间、显示选项）并调用服务

### 2. 多城市数据模型

`trafficDataService.js` 中定义城市-道路映射：
```javascript
const citiesData = {
  beijing: { name: '北京', center: [116.397428, 39.90923], zoom: 13 },
  shanghai: { name: '上海', center: [121.472644, 31.231706], zoom: 13 },
  shenzhen: { name: '深圳', center: [114.057355, 22.543099], zoom: 13 }
}
const cityRoads = {
  beijing: beij_roads,      // 北京 4 条道路
  shanghai: shanghai_roads,  // 上海 2 条道路
  shenzhen: shenzhen_roads   // 深圳 2 条道路
}
```

**添加新城市方法**：
1. 在 `citiesData` 中添加城市定义
2. 在顶部定义该城市的道路数组（如 `new_city_roads`）
3. 在 `cityRoads` 映射中注册
4. 调用 `getAllCities()` 自动暴露新城市

### 3. 5 大功能的实现模式

#### 功能 1：路线规划（RoutePanel.vue）
- **入参**：起点道路 ID、终点道路 ID、城市码
- **出参**：路线对象（总距离、预计时间、拥堵指数、路段详情）
- **关键方法**：`trafficDataService.planRoute()`
- **显示逻辑**：绿色（推荐）/ 黄色（一般）/ 红色（不推荐）基于平均拥堵指数

#### 功能 2：实时告警（TrafficAlerts.vue）
- **自动刷新**：每 30 秒调用 `getTrafficAlerts()`
- **阈值控制**：Slider 可调 1-5 的拥堵指数阈值
- **严重级别**：指数 > 4 为"严重"，2-4 为"中等"
- **交互**：用户可单个关闭告警，已关闭告警记录在 `dismissedAlerts`

#### 功能 3：历史回放（TimelinePlayer.vue）
- **数据获取**：`getHistoricalSnapshots(startTime, endTime, intervalMinutes)`
- **播放速度**：0.5x / 1x / 2x 可选
- **进度条**：Slider 控制当前快照索引，时间轴与播放同步
- **关键字段**：快照数组包含多个 `{ timestamp, roads: [] }` 对象

#### 功能 4：数据导出（DataExport.vue）
- **报告类型**：daily / weekly / monthly / custom
- **导出格式**：CSV / JSON / 打印预览
- **报告数据结构**：
  ```javascript
  {
    reportId, cityCode, reportType, startTime, endTime, generatedAt,
    summary: { totalRoads, congestionRoads, averageSpeed, peakHour, trafficFlow },
    hourlyData: [{ hour, avgCongestion, trafficFlow, averageSpeed }, ...],
    roadData: [{ roadId, roadName, type, length, avgCongestion, avgSpeed, totalFlow }, ...]
  }
  ```
- **导出方式**：使用 Blob + URL.createObjectURL 进行浏览器端下载

#### 功能 5：多城市支持（CitySelector.vue）
- **触发方式**：点击城市卡片发出 `city-change` 事件
- **App 响应**：更新 `cityCode` 状态、更新地图中心/缩放、重新加载数据
- **服务接口**：`getAllCities()` 列出所有城市，`getCityInfo(code)` 获取单个城市配置

## 关键代码位置与模式

### 地图配置与加载错误处理
**文件**：`src/components/MapContainer.vue` (initMap 方法)
- **重要修复**：加入了 `amapConfig.key` 验证（旧版为占位符 `'your-amap-key'`），若未替换会显示清晰错误提示
- **配置来源**：`src/config/amap.config.js`
- **使用场景**：若 key 为空/占位符，组件会在控制台和 UI 弹出警告，避免加载失败

### 数据服务模拟机制
**文件**：`src/services/trafficDataService.js`
- **数据生成函数**：
  - `generateRoadTrafficData(roadId, time)` - 返回随机拥堵/速度/流量数据
  - `generateTimeSeriesData(startTime, hours)` - 生成 24 小时时间序列
- **所有 Promise 使用 setTimeout 模拟网络延迟**（200-500ms）
- **接入真实 API 的方法**：替换相应函数的实现，保持返回数据结构一致

### 状态管理流程（App.vue）
1. **初始化**：mounted 时调用 `loadData()` → 同时加载道路 + 交通数据
2. **城市切换**：`handleCityChange(cityCode)` → 更新 mapCenter/mapZoom + 重新加载
3. **时间更改**：`handleTimeChange(time)` → 只刷新 `trafficData`（地图和排行动态更新）
4. **定时刷新**：设置 30 秒定时器自动调用 `loadTrafficData()`

### 关键计算属性（App.vue computed）
```javascript
filteredRoads        // 按选中的道路类型过滤
congestionCount      // 统计拥堵路段数（拥堵指数 >= 3）
averageSpeed         // 计算平均车速
totalTrafficFlow     // 汇总总流量
```

## 工作流与开发建议

### 启动与调试
```bash
# 1. 安装依赖（首次）
npm install

# 2. 启动开发服务器
npm run serve
# 访问 http://localhost:8080

# 3. 检查高德 Key 配置
# 编辑 src/config/amap.config.js，替换 key: 'your-amap-key' 为真实 key
# 若 key 为占位符，MapContainer.vue 中的验证会在控制台打印警告

# 4. 构建生产版
npm run build

# 5. Lint 检查
npm run lint
```

### 常见修改场景

**场景 1：添加新的道路数据源**
- 修改 `trafficDataService.js` 中对应城市的道路数组
- 或接入真实 API：替换 `getRoads()` 方法实现

**场景 2：调整告警阈值和刷新频率**
- 告警阈值：编辑 `TrafficAlerts.vue` 中的初始 `congestionThreshold` 值
- 自动刷新间隔：修改 `TrafficAlerts.vue` 中的 `setInterval(..., 30000)` 和 `App.vue` 中的 30000 毫秒

**场景 3：扩展路线规划逻辑**
- 当前实现：随机中间路段 + 简单距离和时间计算
- 改进方向：连接真实路由服务（如高德导航 API）、加入实时交通权重

**场景 4：优化历史回放性能**
- 当前：一次性加载所有快照并在内存中播放
- 改进：分页加载、虚拟滚动、增量更新

**场景 5：支持自定义告警规则**
- 扩展 `TrafficAlerts` 组件以保存用户自定义规则到 localStorage
- 在 `getTrafficAlerts()` 后应用多条规则进行过滤

## 新功能集成要点

### 组件间通信
- **父→子**：通过 props（如 `cityCode`, `roads`）传递数据
- **子→父**：通过 `$emit` 发送事件（如 `@city-change`）
- **跨组件**：统一通过 `App.vue` 作为中枢协调

### Element UI 版本限制
- 当前使用 Element UI 2.15（Vue 2 专用）
- 某些新组件（Tab、Slider、DatePicker、Badge）需确保版本兼容

### 高德地图集成
- **关键配置**：`src/config/amap.config.js` 中的 `plugins` 数组
- **已启用插件**：Heatmap（热力图）、ToolBar（工具条）、Scale（比例尺）、Geolocation（定位）
- **扩展方向**：在 plugins 中添加 AMap.RoadInfoSearch、AMap.DragRoute 等，修改 MapContainer.vue 使用

## 测试与质量保证

### 单元测试建议
- 测试 `trafficDataService` 各方法的返回数据结构
- 验证城市切换后 mapCenter 更新正确性
- 检查告警生成逻辑（拥堵指数阈值）

### 集成测试
- 从选择城市 → 规划路线 → 查看告警 → 导出数据 的完整流程
- 验证地图与左侧面板数据同步

### 性能优化
- 定时器（30 秒刷新）和播放计时器会积累内存，确保 beforeDestroy 中正确清理
- 大数据量时考虑虚拟化渲染（Road status cards、Table rows）

## 扩展功能优先级建议

1. **优先级 1**：接入真实交通数据 API（替换 Mock 服务）
2. **优先级 2**：增加事件标注（事故、施工）、路段搜索、自定义告警规则
3. **优先级 3**：实现路线对比、多目标优化、移动端响应式适配
4. **优先级 4**：集成用户登录、历史搜索、收藏夹、数据权限管理

## 常见错误与排查

| 现象 | 原因 | 解决方案 |
|------|------|--------|
| 地图为空白 | 高德 Key 未配置或无效 | 检查 `amap.config.js`，替换有效的 Key，检查浏览器控制台错误 |
| 告警不出现 | 拥堵指数随机值未超过阈值 | 降低 Slider 阈值或检查服务模拟数据范围 |
| 历史回放卡顿 | 一次加载过多快照 | 减少 `intervalMinutes` 参数（从 30 改为 60）或优化播放速度 |
| 导出 CSV 乱码 | 字符编码问题 | 确保 Blob 类型为 `text/csv;charset=utf-8` |
| 城市切换无效 | App.vue 未响应 `city-change` 事件 | 检查 `handleCityChange` 是否在 App 中定义 |

## 文件修改历史

- **trafficDataService.js**：添加多城市数据模型、5 大功能方法
- **App.vue**：集成 10 个组件、添加城市切换、支持 Tabs 布局
- **MapContainer.vue**：增加 Key 验证逻辑
- **新增组件**：RoutePanel.vue、TrafficAlerts.vue、TimelinePlayer.vue、DataExport.vue、CitySelector.vue

---

**最后更新**：2025-11-26  
**维护者**：AI 编程团队
