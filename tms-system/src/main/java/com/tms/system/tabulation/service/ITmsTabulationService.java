package com.tms.system.tabulation.service;

import java.util.List;
import java.util.Map;
import com.tms.system.tabulation.domain.dto.TmsTabulationQuery;
import com.tms.system.tabulation.domain.dto.TmsTabulationSaveReq;
import com.tms.system.tabulation.domain.vo.TmsTabulationVo;

/**
 * 运单列表 服务层
 */
public interface ITmsTabulationService {
    /**
     * 根据条件查询运单列表
     *
     * @param query 运单查询条件
     * @return 运单列表
     */
    List<TmsTabulationVo> selectTabulationList(TmsTabulationQuery query);

    /**
     * 按主键查询运单
     *
     * @param waybillId 运单ID
     * @return 运单信息
     */
    TmsTabulationVo selectTabulationById(Long waybillId);

    /**
     * 新增运单
     *
     * @param waybill 运单保存参数
     * @return 结果
     */
    int insertTabulation(TmsTabulationSaveReq waybill);

    /**
     * 修改运单
     *
     * @param waybill 运单保存参数
     * @return 结果
     */
    int updateTabulation(TmsTabulationSaveReq waybill);

    /**
     * 司机确认发车：待发车 → 运输中
     *
     * @param waybillId 运单ID
     * @param userId 当前登录用户ID
     * @return 更新后的运单
     */
    TmsTabulationVo departByDriver(Long waybillId, Long userId);

    /**
     * 司机确认送达：运输中 → 待客户确认
     *
     * @param waybillId 运单ID
     * @param userId 当前登录用户ID
     * @return 更新后的运单
     */
    TmsTabulationVo arriveByDriver(Long waybillId, Long userId);

    /**
     * 本运单货物全部客户确认后：待客户确认 → 已签收
     *
     * @param waybillId 运单ID
     */
    void markSignedIfAllCargoConfirmed(Long waybillId);

    /**
     * 批量删除运单
     *
     * @param waybillIds 运单ID数组
     * @return 结果
     */
    int deleteTabulationByIds(Long[] waybillIds);

    /**
     * 统计系统用户是否已有待发车或运输中的运单
     *
     * @param userId 系统用户ID
     * @return 占用运单数量
     */
    int countOccupiedByUserId(Long userId);

    /**
     * 查询当前被待发车、运输中运单占用的司机档案ID列表
     *
     * @return 司机ID列表
     */
    List<Long> selectOccupiedDriverIds();

    /**
     * 统计运单各状态数量（含 all 汇总）
     *
     * @return key 为运单状态（含 all），value 为数量字符串
     */
    Map<String, String> countFormWaybillStatus();

    /**
     * 统计指定司机运单各状态数量（含 all、signed_today）
     *
     * @param driverId 司机档案ID
     * @return key 为运单状态（含 all、signed_today），value 为数量字符串
     */
    Map<String, String> countDriverWaybillStatus(Long driverId);
}