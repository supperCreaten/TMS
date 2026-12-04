package com.tms.system.resource.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import com.tms.system.resource.domain.dto.TmsVehicleQuery;
import com.tms.system.resource.domain.dto.TmsVehicleSaveReq;
import com.tms.system.resource.domain.vo.TmsVehicleVo;

/**
 * 车辆 数据层
 */
public interface TmsVehicleMapper {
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
     * 校验车牌号是否唯一
     *
     * @param plateNo 车牌号码
     * @return 已存在的车辆，无则 null
     */
    TmsVehicleVo checkPlateNoUnique(@Param("plateNo") String plateNo);

    /**
     * 批量查询已存在车牌号
     */
    List<String> selectExistingPlateNos(@Param("plateNos") List<String> plateNos);

    /**
     * 按前缀查询最大车辆编号
     *
     * @param prefix 编号前缀
     * @return 最大编号，无则 null
     */
    String selectMaxVehicleNoByPrefix(@Param("prefix") String prefix);

    /**
     * 新增车辆
     *
     * @param vehicle 车辆参数
     * @return 影响行数
     */
    int insertVehicle(TmsVehicleSaveReq vehicle);

    /**
     * 批量新增车辆
     */
    int batchInsertVehicle(@Param("list") List<TmsVehicleSaveReq> list);

    /**
     * 修改车辆
     *
     * @param vehicle 车辆参数
     * @return 影响行数
     */
    int updateVehicle(TmsVehicleSaveReq vehicle);

    /**
     * 批量逻辑删除车辆
     *
     * @param vehicleIds 车辆ID数组
     * @return 影响行数
     */
    int deleteVehicleByIds(@Param("vehicleIds") Long[] vehicleIds);
}
