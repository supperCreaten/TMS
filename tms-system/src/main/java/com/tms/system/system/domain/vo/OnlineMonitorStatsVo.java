package com.tms.system.system.domain.vo;

import java.util.ArrayList;
import java.util.List;
import lombok.Data;

/**
 * 平台首页：在线会话 + 登录活跃统计
 */
@Data
public class OnlineMonitorStatsVo
{
    /** 当前 WEB 在线会话 */
    private int web;

    /** 当前 APP 在线会话 */
    private int app;

    /** 当前在线合计 */
    private int total;

    /** 近 3 天成功登录次数 */
    private int login3d;

    /** 近 3 天成功登录去重账号数 */
    private int login3dUsers;

    /** 近 7 天成功登录次数 */
    private int login7d;

    /** 近 7 天成功登录去重账号数 */
    private int login7dUsers;

    /** 上一 7 天成功登录次数（用于环比） */
    private int loginPrev7d;

    /** 上一 7 天成功登录去重账号数 */
    private int loginPrev7dUsers;

    /** 今日成功登录次数 */
    private int loginToday;

    /** 今日成功登录去重账号数 */
    private int loginTodayUsers;

    /** 昨日成功登录次数 */
    private int loginYesterday;

    /** 近 7 天失败登录次数 */
    private int fail7d;

    /** 今日失败登录次数 */
    private int failToday;

    /** 近 7 天 WEB 成功登录次数 */
    private int login7dWeb;

    /** 近 7 天 APP 成功登录次数 */
    private int login7dApp;

    /** 近 7 天去重 IP 数 */
    private int uniqueIp7d;

    /** 近 7 天高峰时段文案，如 09:00 */
    private String peakHour;

    /** 近 7 天高峰时段登录次数 */
    private int peakHourCount;

    /** 近 7 天按小时分布（0-23） */
    private List<NameValueVo> hourBuckets = new ArrayList<>();

    /** 近 7 天按日成功登录 */
    private List<NameValueVo> dayBuckets = new ArrayList<>();

    /** 近 7 天按日失败登录 */
    private List<NameValueVo> failDayBuckets = new ArrayList<>();

    /** 近 7 天按日 WEB 登录 */
    private List<NameValueVo> webDayBuckets = new ArrayList<>();

    /** 近 7 天按日 APP 登录 */
    private List<NameValueVo> appDayBuckets = new ArrayList<>();

    /** 近 7 天端类型分布 */
    private List<NameValueVo> clientBuckets = new ArrayList<>();

    /** 近 7 天浏览器 TOP */
    private List<NameValueVo> browserBuckets = new ArrayList<>();

    /** 近 7 天操作系统 TOP */
    private List<NameValueVo> osBuckets = new ArrayList<>();

    /** 近 7 天登录地 TOP */
    private List<NameValueVo> locationBuckets = new ArrayList<>();

    /** 近 7 天按星期分布（周一…周日） */
    private List<NameValueVo> weekdayBuckets = new ArrayList<>();

    /** 近 7 天日×小时热力单元格 */
    private List<HeatCellVo> heatCells = new ArrayList<>();

    /** 近 7 天活跃账号 TOP */
    private List<NameValueVo> topUsers = new ArrayList<>();

    /** 最近成功登录记录 */
    private List<RecentLoginVo> recentLogins = new ArrayList<>();

    @Data
    public static class NameValueVo
    {
        private String name;
        private int value;

        public NameValueVo()
        {
        }

        public NameValueVo(String name, int value)
        {
            this.name = name;
            this.value = value;
        }
    }

    @Data
    public static class HeatCellVo
    {
        /** 日标签，如 03-11 */
        private String day;

        /** 小时 0-23 */
        private int hour;

        private int value;

        public HeatCellVo()
        {
        }

        public HeatCellVo(String day, int hour, int value)
        {
            this.day = day;
            this.hour = hour;
            this.value = value;
        }
    }

    @Data
    public static class RecentLoginVo
    {
        private String userName;
        private String clientType;
        private String ipaddr;
        private String loginTime;

        public RecentLoginVo()
        {
        }

        public RecentLoginVo(String userName, String clientType, String ipaddr, String loginTime)
        {
            this.userName = userName;
            this.clientType = clientType;
            this.ipaddr = ipaddr;
            this.loginTime = loginTime;
        }
    }
}
