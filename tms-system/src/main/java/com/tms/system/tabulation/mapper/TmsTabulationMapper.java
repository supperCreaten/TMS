package com.tms.system.tabulation.mapper;

import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.MapKey;
import org.apache.ibatis.annotations.Param;
import com.tms.system.tabulation.domain.dto.TmsTabulationQuery;
import com.tms.system.tabulation.domain.dto.TmsTabulationSaveReq;
import com.tms.system.tabulation.domain.vo.TmsTabulationVo;
import com.tms.system.tabulation.domain.vo.WaybillStatusCount;

/**
 * 运单列表 数据层
 */
public interface TmsTabulationMapper {
    /**
     * 运单分页/列表查询
     */
    List<TmsTabulationVo> selectTabulationList(TmsTabulationQuery query);

    /**
     * 按主键查询
     */
    TmsTabulationVo selectTabulationById(Long waybillId);

    /**
     * 按运单号前缀查询最大编号
     */
    String selectMaxWaybillNoByPrefix(@Param("prefix") String prefix);

    /**
     * 指定系统用户是否已有占用中的运单（经 driver_id → tms_driver.user_id）
     */
    int countOccupiedByUserId(@Param("userId") Long userId, @Param("statuses") List<String> statuses);

    /**
     * 当前被指定状态运单占用的司机档案ID
     */
    List<Long> selectOccupiedDriverIds(@Param("statuses") List<String> statuses);

    /**
     * 新增运单
     */
    int insertTabulation(TmsTabulationSaveReq waybill);

    /**
     * 修改运单
     */
    int updateTabulation(TmsTabulationSaveReq waybill);

    /**
     * 批量逻辑删除
     */
    int deleteTabulationByIds(@Param("waybillIds") Long[] waybillIds);

    /**
     * 统计运单各个状态数量（含 ROLLUP 汇总行，状态为 all）
     *
     * @return key 为 waybillStatus，value 为数量对象
     */
    @MapKey("waybillStatus")
    Map<String, WaybillStatusCount> countFormWaybillStatus();

    /**
     * 按司机统计运单各状态数量（含 ROLLUP 汇总行，状态为 all）
     *
     * @param driverId 司机档案ID
     * @return key 为 waybillStatus，value 为数量对象
     */
    @MapKey("waybillStatus")
    Map<String, WaybillStatusCount> countFormWaybillStatusByDriverId(@Param("driverId") Long driverId);

    /**
     * 司机今日签收数量（按实际收货时间，缺省回退创建时间）
     *
     * @param driverId 司机档案ID
     * @return 今日签收运单数
     */
    int countSignedTodayByDriverId(@Param("driverId") Long driverId);
}
