package com.tms.system.order.service;

import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.order.domain.dto.TmsOrderConfirmReceiveReq;
import com.tms.system.order.domain.dto.TmsOrderDispatchVehiclesReq;
import com.tms.system.order.domain.dto.TmsOrderGrabReq;
import com.tms.system.order.domain.dto.TmsOrderPublishGrabReq;
import com.tms.system.order.domain.dto.TmsOrderQuery;
import com.tms.system.order.domain.dto.TmsOrderSaveReq;
import com.tms.system.order.domain.vo.TmsOrderTakeResultVo;
import com.tms.system.order.domain.vo.TmsOrderVo;

import java.util.List;
import java.util.Map;

/**
 * 订单 业务层
 */
public interface ITmsOrderService {

    /**
     * 分页查询订单列表
     *
     * @param orderQuery 查询条件
     * @return 订单列表
     */
    List<TmsOrderVo> selectPageQuery(TmsOrderQuery orderQuery);

    /**
     * 新增订单及货物明细
     * <p>订单编号规则：YWDD + yyyyMMdd + 四位自增序号</p>
     *
     * @param tmsOrderSaveReq 订单及货物
     */
    void insertOrder(TmsOrderSaveReq tmsOrderSaveReq);

    /**
     * 修改订单及货物明细
     *
     * @param tmsOrderSaveReq 订单及货物（须含 orderId）
     */
    void updateOrder(TmsOrderSaveReq tmsOrderSaveReq);


    /**
     * 接单 / 取消接单。
     * <p>接单时跳过已接单订单，仅对待接单更新状态并创建合同，返回处理结果供前端提示。</p>
     *
     * @param type     take=接单，cancel=取消接单
     * @param orderIds 订单id集合
     * @return 成功/已接单/跳过明细与汇总文案
     */
    TmsOrderTakeResultVo takeOrderByIds(String type, List<Long> orderIds);

    /**
     * 按主键查询订单及货物明细
     *
     * @param orderId 订单主键ID
     * @return 订单详情
     */
    TmsOrderVo selectOrderById(Long orderId);


    /**
     * 批量删除订单
     *
     * @param orderIds 订单主键id集合
     */
    void deleteBatchById(List<Long> orderIds);

    /**
     * 调度本公司车辆
     *
     * @param dispatchVehiclesReq 调度相关
     */
    void dispatchVehicles(TmsOrderDispatchVehiclesReq dispatchVehiclesReq);

    /**
     * 发布社会抢单（accepted → open_for_grab）
     *
     * @param req 抢单发布参数
     */
    void publishGrab(TmsOrderPublishGrabReq req);

    /**
     * 货源大厅分页（仅 open_for_grab）
     *
     * @param query 查询条件（transportType 等）
     * @return 订单列表
     */
    List<TmsOrderVo> selectHallPageQuery(TmsOrderQuery query);

    /**
     * 货源大厅详情（仅 open_for_grab，供司机端查看）
     *
     * @param orderId 订单ID
     * @return 货源详情
     */
    TmsOrderVo selectHallOrderById(Long orderId);

    /**
     * 司机端：查看本人运单关联的订单详情（不限大厅状态）
     *
     * @param orderId 订单ID
     * @return 订单详情
     */
    TmsOrderVo selectDriverOrderById(Long orderId);

    /**
     * 司机抢单（open_for_grab → pending_depart，生成运单）
     *
     * @param req 抢单参数
     */
    void grabOrder(TmsOrderGrabReq req);

    /**
     * 查询已被待发车、运输中运单占用的司机ID列表
     *
     * @return 司机ID列表
     */
    List<Long> selectOccupiedDriverIds();

    /**
     * 查询调度可选司机
     * <p>启用状态，且没有待发车或运输中的运单。</p>
     *
     * @param query 司机查询条件
     * @return 可选司机列表
     */
    List<TmsDriverVo> selectAvailableDrivers(TmsDriverQuery query);

    /**
     * 按照状态统计数量
     *
     * @return 统计数量
     */
    Map<String, String> countFormOrderStatus();

    /**
     * 司机发车后同步订单：待发车 → 运输中
     *
     * @param orderId 订单ID
     */
    void syncStatusAfterWaybillDepart(Long orderId);

    /**
     * 司机送达后：货物标为已送达，并按货物到货情况刷新订单状态
     *
     * @param waybillId 运单ID
     * @param orderId   订单ID
     */
    void syncStatusAfterWaybillArrive(Long waybillId, Long orderId);

    /**
     * 客户确认收货（按货物）；全部确认后订单 → 已完成
     *
     * @param req 确认参数
     * @return 更新后的订单详情
     */
    TmsOrderVo confirmReceive(TmsOrderConfirmReceiveReq req);
}
