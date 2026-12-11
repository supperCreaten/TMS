package com.tms.system.system.service.impl;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.tms.common.constant.CacheConstants;
import com.tms.common.core.redis.RedisCache;
import com.tms.common.utils.StringUtils;
import com.tms.system.system.domain.vo.OnlineMonitorStatsVo;
import com.tms.system.system.mapper.SysLogininforMapper;
import com.tms.system.system.service.IOnlineStatsService;

/**
 * 基于 Redis refreshToken + 登录日志统计在线与活跃。
 */
@Service
public class OnlineStatsServiceImpl implements IOnlineStatsService
{
    private static final String CLIENT_APP = "app";
    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("MM-dd");
    private static final String[] WEEKDAY_LABELS = { "周日", "周一", "周二", "周三", "周四", "周五", "周六" };

    @Autowired
    private RedisCache redisCache;

    @Autowired
    private SysLogininforMapper logininforMapper;

    @Override
    public OnlineMonitorStatsVo buildMonitorStats()
    {
        OnlineMonitorStatsVo vo = new OnlineMonitorStatsVo();
        fillOnlineSessions(vo);
        vo.setLogin3d(safeCount(() -> logininforMapper.countSuccessLoginsSinceDays(3)));
        vo.setLogin3dUsers(safeCount(() -> logininforMapper.countSuccessLoginUsersSinceDays(3)));
        vo.setLogin7d(safeCount(() -> logininforMapper.countSuccessLoginsSinceDays(7)));
        vo.setLogin7dUsers(safeCount(() -> logininforMapper.countSuccessLoginUsersSinceDays(7)));
        vo.setLoginPrev7d(safeCount(() -> logininforMapper.countSuccessLoginsRange(7, 7)));
        vo.setLoginPrev7dUsers(safeCount(() -> logininforMapper.countSuccessLoginUsersRange(7, 7)));
        vo.setLoginToday(safeCount(logininforMapper::countSuccessLoginsToday));
        vo.setLoginTodayUsers(safeCount(logininforMapper::countSuccessLoginUsersToday));
        vo.setLoginYesterday(safeCount(logininforMapper::countSuccessLoginsYesterday));
        vo.setFail7d(safeCount(() -> logininforMapper.countFailLoginsSinceDays(7)));
        vo.setFailToday(safeCount(logininforMapper::countFailLoginsToday));
        vo.setUniqueIp7d(safeCount(() -> logininforMapper.countDistinctSuccessIpsSinceDays(7)));
        vo.setHourBuckets(buildHourBuckets(7));
        vo.setDayBuckets(buildDayBuckets(7, true));
        vo.setFailDayBuckets(buildDayBuckets(7, false));
        fillClientDayBuckets(vo, 7);
        fillClientBuckets(vo);
        vo.setBrowserBuckets(buildNamedBuckets(() -> logininforMapper.selectSuccessLoginBrowserBuckets(7, 6)));
        vo.setOsBuckets(buildNamedBuckets(() -> logininforMapper.selectSuccessLoginOsBuckets(7, 6)));
        vo.setLocationBuckets(buildNamedBuckets(() -> logininforMapper.selectSuccessLoginLocationBuckets(7, 6)));
        vo.setWeekdayBuckets(buildWeekdayBuckets(7));
        vo.setHeatCells(buildHeatCells(7));
        fillPeakHour(vo);
        vo.setTopUsers(buildTopUsers(7, 8));
        vo.setRecentLogins(buildRecentLogins(10));
        return vo;
    }

    private void fillOnlineSessions(OnlineMonitorStatsVo vo)
    {
        int web = 0;
        int app = 0;
        Set<String> keys = redisCache.scanKeys(CacheConstants.REFRESH_TOKEN_KEY + "*");
        if (keys != null)
        {
            for (String key : keys)
            {
                Object raw = redisCache.getCacheObject(key);
                if (!(raw instanceof Map<?, ?> session) || session.isEmpty())
                {
                    continue;
                }
                Object clientTypeObj = session.get("clientType");
                String clientType = clientTypeObj == null ? "" : StringUtils.trim(String.valueOf(clientTypeObj));
                if (CLIENT_APP.equalsIgnoreCase(clientType))
                {
                    app++;
                }
                else
                {
                    web++;
                }
            }
        }
        vo.setWeb(web);
        vo.setApp(app);
        vo.setTotal(web + app);
    }

    private void fillClientBuckets(OnlineMonitorStatsVo vo)
    {
        int web = 0;
        int app = 0;
        List<Map<String, Object>> rows = safeList(() -> logininforMapper.selectSuccessLoginClientBuckets(7));
        for (Map<String, Object> row : rows)
        {
            String client = String.valueOf(row.get("clientType") == null ? "web" : row.get("clientType"));
            int cnt = toInt(row.get("cnt"));
            if (CLIENT_APP.equalsIgnoreCase(client))
            {
                app += cnt;
            }
            else
            {
                web += cnt;
            }
        }
        vo.setLogin7dWeb(web);
        vo.setLogin7dApp(app);
        List<OnlineMonitorStatsVo.NameValueVo> buckets = new ArrayList<>(2);
        buckets.add(new OnlineMonitorStatsVo.NameValueVo("WEB", web));
        buckets.add(new OnlineMonitorStatsVo.NameValueVo("APP", app));
        vo.setClientBuckets(buckets);
    }

    private void fillClientDayBuckets(OnlineMonitorStatsVo vo, int days)
    {
        Map<String, Integer> webMap = new HashMap<>();
        Map<String, Integer> appMap = new HashMap<>();
        List<Map<String, Object>> rows = safeList(() -> logininforMapper.selectSuccessLoginDayClientBuckets(days));
        for (Map<String, Object> row : rows)
        {
            Object day = row.get("day");
            if (day == null)
            {
                continue;
            }
            String key = String.valueOf(day);
            int cnt = toInt(row.get("cnt"));
            String client = String.valueOf(row.get("clientType") == null ? "web" : row.get("clientType"));
            if (CLIENT_APP.equalsIgnoreCase(client))
            {
                appMap.merge(key, cnt, Integer::sum);
            }
            else
            {
                webMap.merge(key, cnt, Integer::sum);
            }
        }
        List<OnlineMonitorStatsVo.NameValueVo> webList = new ArrayList<>(days);
        List<OnlineMonitorStatsVo.NameValueVo> appList = new ArrayList<>(days);
        LocalDate today = LocalDate.now();
        for (int i = days - 1; i >= 0; i--)
        {
            String label = today.minusDays(i).format(DAY_FMT);
            webList.add(new OnlineMonitorStatsVo.NameValueVo(label, webMap.getOrDefault(label, 0)));
            appList.add(new OnlineMonitorStatsVo.NameValueVo(label, appMap.getOrDefault(label, 0)));
        }
        vo.setWebDayBuckets(webList);
        vo.setAppDayBuckets(appList);
    }

    private void fillPeakHour(OnlineMonitorStatsVo vo)
    {
        String peak = "—";
        int peakCount = 0;
        for (OnlineMonitorStatsVo.NameValueVo item : vo.getHourBuckets())
        {
            if (item.getValue() > peakCount)
            {
                peakCount = item.getValue();
                peak = item.getName();
            }
        }
        vo.setPeakHour(peakCount > 0 ? peak : "—");
        vo.setPeakHourCount(peakCount);
    }

    private List<OnlineMonitorStatsVo.NameValueVo> buildHourBuckets(int days)
    {
        int[] hours = new int[24];
        List<Map<String, Object>> rows = safeList(() -> logininforMapper.selectSuccessLoginHourBuckets(days));
        for (Map<String, Object> row : rows)
        {
            int hour = toInt(row.get("hour"));
            if (hour < 0 || hour > 23)
            {
                continue;
            }
            hours[hour] = toInt(row.get("cnt"));
        }
        List<OnlineMonitorStatsVo.NameValueVo> list = new ArrayList<>(24);
        for (int i = 0; i < 24; i++)
        {
            list.add(new OnlineMonitorStatsVo.NameValueVo(String.format("%02d:00", i), hours[i]));
        }
        return list;
    }

    private List<OnlineMonitorStatsVo.NameValueVo> buildDayBuckets(int days, boolean success)
    {
        Map<String, Integer> map = new HashMap<>();
        List<Map<String, Object>> rows = safeList(() -> success
                ? logininforMapper.selectSuccessLoginDayBuckets(days)
                : logininforMapper.selectFailLoginDayBuckets(days));
        for (Map<String, Object> row : rows)
        {
            Object day = row.get("day");
            if (day == null)
            {
                continue;
            }
            map.put(String.valueOf(day), toInt(row.get("cnt")));
        }
        List<OnlineMonitorStatsVo.NameValueVo> list = new ArrayList<>(days);
        LocalDate today = LocalDate.now();
        for (int i = days - 1; i >= 0; i--)
        {
            String label = today.minusDays(i).format(DAY_FMT);
            list.add(new OnlineMonitorStatsVo.NameValueVo(label, map.getOrDefault(label, 0)));
        }
        return list;
    }

    private List<OnlineMonitorStatsVo.NameValueVo> buildNamedBuckets(ListSupplier supplier)
    {
        List<OnlineMonitorStatsVo.NameValueVo> list = new ArrayList<>();
        for (Map<String, Object> row : safeList(supplier))
        {
            Object name = row.get("name");
            if (name == null || StringUtils.isEmpty(String.valueOf(name)))
            {
                continue;
            }
            list.add(new OnlineMonitorStatsVo.NameValueVo(String.valueOf(name), toInt(row.get("cnt"))));
        }
        return list;
    }

    private List<OnlineMonitorStatsVo.NameValueVo> buildWeekdayBuckets(int days)
    {
        int[] counts = new int[7];
        for (Map<String, Object> row : safeList(() -> logininforMapper.selectSuccessLoginWeekdayBuckets(days)))
        {
            int weekday = toInt(row.get("weekday"));
            if (weekday < 1 || weekday > 7)
            {
                continue;
            }
            counts[weekday - 1] = toInt(row.get("cnt"));
        }
        // 展示顺序：周一…周日
        int[] order = { 2, 3, 4, 5, 6, 7, 1 };
        List<OnlineMonitorStatsVo.NameValueVo> list = new ArrayList<>(7);
        for (int weekday : order)
        {
            list.add(new OnlineMonitorStatsVo.NameValueVo(WEEKDAY_LABELS[weekday - 1], counts[weekday - 1]));
        }
        return list;
    }

    private List<OnlineMonitorStatsVo.HeatCellVo> buildHeatCells(int days)
    {
        List<OnlineMonitorStatsVo.HeatCellVo> list = new ArrayList<>();
        for (Map<String, Object> row : safeList(() -> logininforMapper.selectSuccessLoginHeatCells(days)))
        {
            Object day = row.get("day");
            if (day == null)
            {
                continue;
            }
            int hour = toInt(row.get("hour"));
            if (hour < 0 || hour > 23)
            {
                continue;
            }
            list.add(new OnlineMonitorStatsVo.HeatCellVo(String.valueOf(day), hour, toInt(row.get("cnt"))));
        }
        return list;
    }

    private List<OnlineMonitorStatsVo.NameValueVo> buildTopUsers(int days, int limit)
    {
        List<OnlineMonitorStatsVo.NameValueVo> list = new ArrayList<>();
        List<Map<String, Object>> rows = safeList(() -> logininforMapper.selectTopSuccessLoginUsers(days, limit));
        for (Map<String, Object> row : rows)
        {
            Object name = row.get("userName");
            if (name == null || StringUtils.isEmpty(String.valueOf(name)))
            {
                continue;
            }
            list.add(new OnlineMonitorStatsVo.NameValueVo(String.valueOf(name), toInt(row.get("cnt"))));
        }
        return list;
    }

    private List<OnlineMonitorStatsVo.RecentLoginVo> buildRecentLogins(int limit)
    {
        List<OnlineMonitorStatsVo.RecentLoginVo> list = new ArrayList<>();
        List<Map<String, Object>> rows = safeList(() -> logininforMapper.selectRecentSuccessLogins(limit));
        for (Map<String, Object> row : rows)
        {
            list.add(new OnlineMonitorStatsVo.RecentLoginVo(
                    String.valueOf(row.getOrDefault("userName", "—")),
                    String.valueOf(row.getOrDefault("clientType", "web")),
                    String.valueOf(row.getOrDefault("ipaddr", "—")),
                    String.valueOf(row.getOrDefault("loginTime", "—"))));
        }
        return list;
    }

    private static int safeCount(IntSupplier supplier)
    {
        try
        {
            return supplier.getAsInt();
        }
        catch (Exception ignored)
        {
            return 0;
        }
    }

    private static List<Map<String, Object>> safeList(ListSupplier supplier)
    {
        try
        {
            List<Map<String, Object>> list = supplier.get();
            return list == null ? List.of() : list;
        }
        catch (Exception ignored)
        {
            return List.of();
        }
    }

    private static int toInt(Object value)
    {
        if (value == null)
        {
            return 0;
        }
        if (value instanceof Number number)
        {
            return number.intValue();
        }
        try
        {
            return Integer.parseInt(String.valueOf(value));
        }
        catch (Exception ignored)
        {
            return 0;
        }
    }

    @FunctionalInterface
    private interface IntSupplier
    {
        int getAsInt();
    }

    @FunctionalInterface
    private interface ListSupplier
    {
        List<Map<String, Object>> get();
    }
}
