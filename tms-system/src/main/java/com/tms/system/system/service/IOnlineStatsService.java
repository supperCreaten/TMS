package com.tms.system.system.service;

import com.tms.system.system.domain.vo.OnlineMonitorStatsVo;

/**
 * 在线会话与登录活跃统计
 */
public interface IOnlineStatsService
{
    /**
     * 平台首页监控统计：在线会话 + 近 3/7 天登录 + 分时段分布。
     */
    OnlineMonitorStatsVo buildMonitorStats();
}
