package com.tms.framework.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * 开启定时任务（WebSocket 在线统计推送等）
 */
@Configuration
@EnableScheduling
public class SchedulingConfig
{
}
