package com.tms.system.tabulation.service;

import java.util.List;
import com.tms.system.tabulation.domain.dto.TmsTabulationQuery;
import com.tms.system.tabulation.domain.dto.TmsTabulationSaveReq;
import com.tms.system.tabulation.domain.vo.TmsTabulationVo;

/**
 * 运单列表 服务层
 */
public interface ITmsTabulationService {
    /**
     * 查询运单列表
     */
    List<TmsTabulationVo> selectTabulationList(TmsTabulationQuery query);

    /**
     * 按主键查询运单
     */
    TmsTabulationVo selectTabulationById(Long waybillId);

    /**
     * 新增运单
     */
    int insertTabulation(TmsTabulationSaveReq waybill);

    /**
     * 修改运单
     */
    int updateTabulation(TmsTabulationSaveReq waybill);

    /**
     * 批量删除运单
     */
    int deleteTabulationByIds(Long[] waybillIds);

    /**
     * 司机是否已有待发车或运输中的运单
     */
    int countOccupiedByDriverId(Long driverId);

    /**
     * 当前被待发车、运输中运单占用的司机
     */
    List<Long> selectOccupiedDriverIds();
}
