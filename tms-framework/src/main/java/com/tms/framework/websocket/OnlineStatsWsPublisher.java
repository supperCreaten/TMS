package com.tms.framework.websocket;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import com.tms.system.system.service.IOnlineStatsService;

/**
 * 有 WebSocket 在线用户时，定时向首页推送在线统计。
 */
@Component
public class OnlineStatsWsPublisher
{
    private static final Logger log = LoggerFactory.getLogger(OnlineStatsWsPublisher.class);

    @Autowired
    private IOnlineStatsService onlineStatsService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private SimpUserRegistry userRegistry;

    @Scheduled(fixedDelay = 15_000, initialDelay = 10_000)
    public void publishOnlineStats()
    {
        if (userRegistry.getUserCount() <= 0)
        {
            return;
        }
        try
        {
            messagingTemplate.convertAndSend(OnlineStatsWsTopics.TOPIC_ONLINE, onlineStatsService.buildMonitorStats());
        }
        catch (Exception e)
        {
            log.warn("推送在线统计失败: {}", e.getMessage());
        }
    }
}
