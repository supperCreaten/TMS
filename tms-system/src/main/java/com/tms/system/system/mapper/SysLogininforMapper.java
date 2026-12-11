package com.tms.system.system.mapper;

import java.util.List;
import java.util.Map;

import org.apache.ibatis.annotations.Param;
import com.tms.system.system.domain.dto.SysLogininforQuery;
import com.tms.system.system.domain.dto.SysLogininforSaveReq;
import com.tms.system.system.domain.vo.SysLogininforVo;

/**
 * 系统访问日志情况信息 数据层（表 sys_login_log）
 *
 * @author tms
 */
public interface SysLogininforMapper {
    /**
     * 新增系统登录日志
     *
     * @param logininfor 访问日志
     */
    public void insertLogininfor(SysLogininforSaveReq logininfor);

    /**
     * 查询系统登录日志集合
     *
     * @param query 查询条件
     * @return 登录记录集合
     */
    public List<SysLogininforVo> selectLogininforList(SysLogininforQuery query);

    /**
     * 查询登录日志详情
     */
    public SysLogininforVo selectLogininforById(Long infoId);

    /**
     * 批量删除系统登录日志
     *
     * @param infoIds 需要删除的登录日志ID
     * @return 结果
     */
    public int deleteLogininforByIds(@Param("infoIds") Long[] infoIds);

    /**
     * 清空系统登录日志
     *
     * @return 结果
     */
    public int cleanLogininfor();

    /**
     * 按天数清理
     */
    public int cleanLogininforByDays(@Param("days") int days);

    /**
     * 近 N 天成功登录次数
     */
    int countSuccessLoginsSinceDays(@Param("days") int days);

    /**
     * 近 N 天成功登录去重账号数
     */
    int countSuccessLoginUsersSinceDays(@Param("days") int days);

    /**
     * 近 N 天成功登录按小时分布（hour, cnt）
     */
    List<Map<String, Object>> selectSuccessLoginHourBuckets(@Param("days") int days);

    /**
     * 近 N 天成功登录按日分布（day, cnt）
     */
    List<Map<String, Object>> selectSuccessLoginDayBuckets(@Param("days") int days);

    /** 今日成功登录次数（自然日） */
    int countSuccessLoginsToday();

    /** 今日成功登录去重账号数 */
    int countSuccessLoginUsersToday();

    /** 昨日成功登录次数 */
    int countSuccessLoginsYesterday();

    /** 近 N 天失败登录次数 */
    int countFailLoginsSinceDays(@Param("days") int days);

    /** 近 N 天成功登录按端类型（clientType, cnt） */
    List<Map<String, Object>> selectSuccessLoginClientBuckets(@Param("days") int days);

    /** 近 N 天活跃账号 TOP */
    List<Map<String, Object>> selectTopSuccessLoginUsers(@Param("days") int days, @Param("limit") int limit);

    /** 最近成功登录记录 */
    List<Map<String, Object>> selectRecentSuccessLogins(@Param("limit") int limit);

    /** 区间成功登录次数：[offsetDays, offsetDays+days) */
    int countSuccessLoginsRange(@Param("offsetDays") int offsetDays, @Param("days") int days);

    /** 区间成功登录去重账号数 */
    int countSuccessLoginUsersRange(@Param("offsetDays") int offsetDays, @Param("days") int days);

    /** 近 N 天失败登录按日分布 */
    List<Map<String, Object>> selectFailLoginDayBuckets(@Param("days") int days);

    /** 近 N 天成功登录按日+端类型 */
    List<Map<String, Object>> selectSuccessLoginDayClientBuckets(@Param("days") int days);

    /** 近 N 天浏览器 TOP */
    List<Map<String, Object>> selectSuccessLoginBrowserBuckets(@Param("days") int days, @Param("limit") int limit);

    /** 近 N 天操作系统 TOP */
    List<Map<String, Object>> selectSuccessLoginOsBuckets(@Param("days") int days, @Param("limit") int limit);

    /** 近 N 天登录地 TOP */
    List<Map<String, Object>> selectSuccessLoginLocationBuckets(@Param("days") int days, @Param("limit") int limit);

    /** 近 N 天按星期分布（weekday 1=周日…7=周六，与 MySQL DAYOFWEEK 一致） */
    List<Map<String, Object>> selectSuccessLoginWeekdayBuckets(@Param("days") int days);

    /** 近 N 天日×小时热力（day, hour, cnt） */
    List<Map<String, Object>> selectSuccessLoginHeatCells(@Param("days") int days);

    /** 近 N 天去重 IP 数 */
    int countDistinctSuccessIpsSinceDays(@Param("days") int days);

    /** 今日失败登录次数 */
    int countFailLoginsToday();
}
