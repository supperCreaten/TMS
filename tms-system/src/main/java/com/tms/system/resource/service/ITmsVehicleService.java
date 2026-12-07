package com.tms.system.resource.service;

import java.util.List;
import org.springframework.web.multipart.MultipartFile;
import com.tms.common.utils.poi.ExcelImportCommitResult;
import com.tms.system.resource.domain.dto.TmsVehicleQuery;
import com.tms.system.resource.domain.dto.TmsVehicleSaveReq;
import com.tms.system.resource.domain.vo.TmsVehicleVo;

/**
 * 车辆 业务层
 */
public interface ITmsVehicleService {
    /**
     * 查询车辆列表
     *
     * @param query 查询条件
     * @return 车辆列表
     */
    List<TmsVehicleVo> selectVehicleList(TmsVehicleQuery query);

    /**
     * 按主键查询车辆
     *
     * @param vehicleId 车辆ID
     * @return 车辆信息
     */
    TmsVehicleVo selectVehicleById(Long vehicleId);

    /**
     * 校验车牌号唯一
     *
     * @param req 车辆参数
     * @return true=唯一
     */
    boolean checkPlateNoUnique(TmsVehicleSaveReq req);

    /**
     * 新增车辆
     *
     * @param req 车辆参数
     * @return 影响行数
     */
    int insertVehicle(TmsVehicleSaveReq req);

    /**
     * 修改车辆
     *
     * @param req 车辆参数
     * @return 影响行数
     */
    int updateVehicle(TmsVehicleSaveReq req);

    /**
     * 批量删除车辆
     *
     * @param vehicleIds 车辆ID数组
     * @return 影响行数
     */
    int deleteVehicleByIds(Long[] vehicleIds);

    /**
     * 导入车辆
     *
     * @param file 导入文件
     * @param partialCommit true=部分校验通过入库；false=全部通过才入库
     * @param operName 操作人
     * @return 导入结果
     */
    ExcelImportCommitResult importVehicle(MultipartFile file, boolean partialCommit, String operName);
}
