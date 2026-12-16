package com.tms.system.order.mapper;

import java.util.List;
import com.tms.system.order.domain.dto.TmsOrderCargoSaveReq;
import com.tms.system.order.domain.vo.TmsOrderCargoVo;
import org.apache.ibatis.annotations.Param;

/**
 * 订单货物信息 数据层
 *
 * @author tms
 */
public interface TmsOrderCargoMapper {
    /**
     * 根据订单ID查询货物列表
     *
     * @param orderId 订单ID
     * @return 货物列表
     */
    List<TmsOrderCargoVo> selectCargoListByOrderId(Long orderId);

    /**
     * 按订单ID集合批量汇总货物件数/重量，并取首条货物类型
     *
     * @param orderIds 订单ID集合
     * @return 每单汇总（quantity/weight/cargoType）
     */
    List<TmsOrderCargoVo> selectCargoAggByOrderIds(@Param("orderIds") List<Long> orderIds);

    /**
     * 新增货物信息
     *
     * @param tmsOrderCargoSaveReq 货物信息
     * @return 结果
     */
    int insertCargo(TmsOrderCargoSaveReq tmsOrderCargoSaveReq);

    /**
     * 批量新增货物信息
     *
     * @param cargoList 货物列表
     * @return 结果
     */
    int batchInsertCargo(@Param("list") List<TmsOrderCargoSaveReq> cargoList);

    /**
     * 修改货物信息
     *
     * @param cargo 货物信息
     * @return 结果
     */
    int updateCargo(TmsOrderCargoSaveReq cargo);

    /**
     * 批量修改货物信息
     *
     * @param cargoList 货物列表
     * @return 结果
     */
    int batchUpdateCargo(@Param("cargoList") List<TmsOrderCargoSaveReq> cargoList);

    /**
     * 回写本趟派车：车辆和所属运单。同一运单上的货物是一辆车、一名司机。
     */
    int updateCargoDispatch(@Param("cargoId") Long cargoId, @Param("vehicleId") String vehicleId,
            @Param("waybillId") Long waybillId);

    /**
     * 按运单查询货物，用于一张运单展示多件货
     */
    List<TmsOrderCargoVo> selectCargoByWaybillIds(@Param("waybillIds") List<Long> waybillIds);

    /**
     * 按订单ID逻辑批量删除货物
     *
     * @param orderIds 订单ID集合
     * @return 结果
     */
    int deleteCargoByOrderIds(List<Long> orderIds);

    /**
     * 按货物ID逻辑删除
     *
     * @param cargoId 货物ID
     * @return 结果
     */
    int deleteCargoById(Long cargoId);

    /**
     * 司机送达：运单下货物 pending → delivered
     *
     * @param waybillId 运单ID
     * @return 更新行数
     */
    int markDeliveredByWaybillId(@Param("waybillId") Long waybillId);

    /**
     * 客户确认收货：指定货物 delivered → confirmed
     *
     * @param orderId  订单ID
     * @param cargoIds 货物ID集合
     * @return 更新行数
     */
    int confirmReceiveByCargoIds(@Param("orderId") Long orderId, @Param("cargoIds") List<Long> cargoIds);

    /**
     * 客户确认收货：订单下全部待确认货物
     *
     * @param orderId 订单ID
     * @return 更新行数
     */
    int confirmReceiveAllDeliveredByOrderId(@Param("orderId") Long orderId);
}
