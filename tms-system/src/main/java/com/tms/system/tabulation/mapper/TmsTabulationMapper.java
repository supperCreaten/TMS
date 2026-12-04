package com.tms.system.tabulation.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import com.tms.system.tabulation.domain.dto.TmsTabulationQuery;
import com.tms.system.tabulation.domain.dto.TmsTabulationSaveReq;
import com.tms.system.tabulation.domain.vo.TmsTabulationVo;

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
     * 司机是否已有待发车或运输中的运单
     */
    int countOccupiedByDriverId(@Param("driverId") Long driverId);

    /**
     * 当前被待发车、运输中运单占用的司机
     */
    List<Long> selectOccupiedDriverIds();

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
}
