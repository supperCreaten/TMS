package com.tms.framework.websocket;

/**
 * 在线监控 WebSocket 目的地常量
 */
public final class OnlineStatsWsTopics
{
    /** 客户端订阅：在线统计广播 */
    public static final String TOPIC_ONLINE = "/topic/monitor/online";

    /** 客户端请求即时刷新 */
    public static final String APP_REFRESH = "/monitor/online/refresh";

    private OnlineStatsWsTopics()
    {
    }
}
