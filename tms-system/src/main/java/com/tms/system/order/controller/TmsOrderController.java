package com.tms.system.order.controller;

import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.order.domain.dto.TmsOrderConfirmReceiveReq;
import com.tms.system.order.domain.dto.TmsOrderDispatchVehiclesReq;
import com.tms.system.order.domain.dto.TmsOrderGrabReq;
import com.tms.system.order.domain.dto.TmsOrderPublishGrabReq;
import com.tms.system.order.domain.dto.TmsOrderQuery;
import com.tms.system.order.domain.dto.TmsOrderSaveReq;
import com.tms.system.order.domain.vo.TmsOrderVo;
import com.tms.system.order.service.ITmsOrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 订单管理
 */
@RestController
@Tag(name = "订单管理")
@RequestMapping("/order")
public class TmsOrderController extends BaseController {
    @Autowired
    private ITmsOrderService orderService;

    /**
     * 根据条件分页查询订单列表
     *
     * @param query 订单查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasPermi('order:list')")
    @Operation(summary = "查询订单分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody TmsOrderQuery query) {
        startPage();
        List<TmsOrderVo> list = orderService.selectPageQuery(query);
        clearPage();
        Map<String,String> totalInfo = orderService.countFormOrderStatus();
        Map<String, Object> extra = new HashMap<>();
        extra.put("totalInfo",totalInfo);
        return getDataTable(list,extra);
    }

    /**
     * 新增订单（含货物明细）
     *
     * @param tmsOrderSaveReq 订单保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('order:create')")
    @Log(title = "订单管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增订单")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsOrderSaveReq tmsOrderSaveReq) {
        orderService.insertOrder(tmsOrderSaveReq);
        return toAjax(true);
    }

    /**
     * 修改订单（含货物明细）
     *
     * @param tmsOrderSaveReq 订单保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('order:edit')")
    @Log(title = "订单管理", businessType = BusinessType.UPDATE)
    @Operation(summary = "修改订单")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody TmsOrderSaveReq tmsOrderSaveReq) {
        orderService.updateOrder(tmsOrderSaveReq);
        return toAjax(true);
    }

    /**
     * 根据订单编号查询订单详情
     *
     * @param orderId 订单编号
     * @return 订单详细信息
     */
    @PreAuthorize("@ss.hasPermi('order:detail')")
    @Operation(summary = "查询订单详情")
    @PostMapping("/queryById/{orderId}")
    public AjaxResult queryById(@PathVariable("orderId") Long orderId) {
        return success(orderService.selectOrderById(orderId));
    }

    /**
     * 批量删除订单
     *
     * @param ids 订单编号集合
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('order:delete')")
    @Log(title = "订单管理", businessType = BusinessType.DELETE)
    @Operation(summary = "删除订单")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody List<Long> ids) {
        orderService.deleteBatchById(ids);
        return toAjax(true);
    }

    /**
     * 批量接单或取消接单
     *
     * @param type 操作类型：take 接单，cancel 取消接单
     * @param ids  订单编号集合
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('order:take')")
    @Operation(summary = "接单/取消接单")
    @PostMapping("/takeOrder/{type}")
    public AjaxResult takeOrder(@PathVariable("type") String type, @RequestBody List<Long> ids) {
        if (type == null || type.isEmpty()) {
            return error("类型不能为空");
        }
        return success(orderService.takeOrderByIds(type, ids));
    }

    /**
     * 订单调度派车
     *
     * @param dispatchVehiclesReq 调度派车信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('order:take')")
    @Operation(summary = "调度")
    @PostMapping("/dispatchVehicles")
    public AjaxResult dispatchVehicles(@RequestBody TmsOrderDispatchVehiclesReq dispatchVehiclesReq) {
        orderService.dispatchVehicles(dispatchVehiclesReq);
        return toAjax(true);
    }

    /**
     * 发布社会抢单
     */
    @PreAuthorize("@ss.hasPermi('order:take')")
    @Log(title = "发布社会抢单", businessType = BusinessType.UPDATE)
    @Operation(summary = "发布社会抢单")
    @PostMapping("/publishGrab")
    public AjaxResult publishGrab(@Validated @RequestBody TmsOrderPublishGrabReq req) {
        orderService.publishGrab(req);
        return toAjax(true);
    }

    /**
     * 货源大厅分页（司机端，登录即可）
     */
    @Operation(summary = "货源大厅分页")
    @PostMapping("/hall/pageQuery")
    public AjaxResult hallPageQuery(@RequestBody(required = false) TmsOrderQuery query) {
        startPage();
        List<TmsOrderVo> list = orderService.selectHallPageQuery(query);
        return getDataTable(list);
    }

    /**
     * 货源大厅详情（司机端，登录即可）
     */
    @Operation(summary = "货源大厅详情")
    @PostMapping("/hall/queryById/{orderId}")
    public AjaxResult hallQueryById(@PathVariable("orderId") Long orderId) {
        return success(orderService.selectHallOrderById(orderId));
    }

    /**
     * 司机端：本人运单关联订单详情（已接单/调度后也可查）
     */
    @Operation(summary = "司机关联订单详情")
    @PostMapping("/driver/queryById/{orderId}")
    public AjaxResult driverQueryById(@PathVariable("orderId") Long orderId) {
        return success(orderService.selectDriverOrderById(orderId));
    }

    /**
     * 司机抢单
     */
    @Log(title = "司机抢单", businessType = BusinessType.UPDATE)
    @Operation(summary = "司机抢单")
    @PostMapping("/hall/grab")
    public AjaxResult hallGrab(@Validated @RequestBody TmsOrderGrabReq req) {
        orderService.grabOrder(req);
        return toAjax(true);
    }

    /**
     * 客户确认收货（按货物；不暴露运单）
     */
    @PreAuthorize("@ss.hasPermi('order:detail')")
    @Log(title = "确认收货", businessType = BusinessType.UPDATE)
    @Operation(summary = "确认收货")
    @PostMapping("/confirmReceive")
    public AjaxResult confirmReceive(@Validated @RequestBody TmsOrderConfirmReceiveReq req) {
        return success(orderService.confirmReceive(req));
    }

    /**
     * 查询调度时需排除的司机编号（已有待发车或运输中运单）
     *
     * @return 占用中的司机编号集合
     */
    @PreAuthorize("@ss.hasPermi('order:take')")
    @Operation(summary = "查询占用中的司机")
    @PostMapping("/occupiedDriverIds")
    public AjaxResult occupiedDriverIds() {
        return success(orderService.selectOccupiedDriverIds());
    }

    /**
     * 分页查询调度可派司机（已排除待发车和运输中占用的司机）
     *
     * @param query 司机查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasPermi('order:take')")
    @Operation(summary = "查询可派司机")
    @PostMapping("/availableDrivers")
    public AjaxResult availableDrivers(@RequestBody(required = false) TmsDriverQuery query) {
        startPage();
        return getDataTable(orderService.selectAvailableDrivers(query));
    }
}