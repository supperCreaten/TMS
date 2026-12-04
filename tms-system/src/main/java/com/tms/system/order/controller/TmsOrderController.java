package com.tms.system.order.controller;

import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.order.domain.dto.TmsOrderDispatchVehiclesReq;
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

import java.util.List;

/**
 * 订单管理
 */
@RestController
@Tag(name = "订单管理")
@RequestMapping("/order")
public class TmsOrderController extends BaseController {
    @Autowired
    private ITmsOrderService orderService;

    @PreAuthorize("@ss.hasPermi('order:list')")
    @Operation(summary = "查询订单分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody TmsOrderQuery query) {
        startPage();
        List<TmsOrderVo> list = orderService.selectPageQuery(query);
        return getDataTable(list);
    }

    /**
     * 新增订单（含货物明细）
     */
    @PreAuthorize("@ss.hasPermi('order:create')")
    @Log(title = "订单管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增订单")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsOrderSaveReq tmsOrderSaveReq) {
        try {
            orderService.insertOrder(tmsOrderSaveReq);
            return toAjax(true);
        } catch (Exception e) {
            throw new SecurityException(e);
        }
    }

    /**
     * 修改订单（含货物明细）
     */
    @PreAuthorize("@ss.hasPermi('order:edit')")
    @Log(title = "订单管理", businessType = BusinessType.UPDATE)
    @Operation(summary = "修改订单")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody TmsOrderSaveReq tmsOrderSaveReq) {
        try {
            orderService.updateOrder(tmsOrderSaveReq);
            return toAjax(true);
        } catch (Exception e) {
            throw new SecurityException(e);
        }
    }

    /**
     * 订单详情
     *
     * @param orderId 订单id
     * @return 订单详细信息
     */
    @PreAuthorize("@ss.hasPermi('order:detail')")
    @Operation(summary = "查询订单详情")
    @PostMapping("/queryById/{orderId}")
    public AjaxResult queryById(@PathVariable("orderId") Long orderId) {
        return success(orderService.selectOrderById(orderId));
    }

    /**
     * 删除订单
     *
     * @param ids 订单id集合
     *
     */
    @PreAuthorize("@ss.hasPermi('order:delete')")
    @Log(title = "订单管理", businessType = BusinessType.DELETE)
    @Operation(summary = "删除订单")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody List<Long> ids) {
        try {
            orderService.deleteBatchById(ids);
            return toAjax(true);
        } catch (Exception e) {
            throw new SecurityException(e);
        }
    }

    /**
     * 接单 / 取消接单
     *
     * @param type take=接单，cancel=取消接单
     * @param ids  订单id集合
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
     * 调度
     * @param dispatchVehiclesReq 调度信息
     */
    @PreAuthorize("@ss.hasPermi('order:take')")
    @Operation(summary = "调度")
    @PostMapping("/dispatchVehicles")
    public AjaxResult dispatchVehicles(@RequestBody TmsOrderDispatchVehiclesReq dispatchVehiclesReq) {
        orderService.dispatchVehicles(dispatchVehiclesReq);
        return toAjax(true);
    }

    /**
     * 调度时排除已有待发车、运输中运单的司机
     */
    @PreAuthorize("@ss.hasPermi('order:take')")
    @Operation(summary = "查询占用中的司机")
    @PostMapping("/occupiedDriverIds")
    public AjaxResult occupiedDriverIds() {
        return success(orderService.selectOccupiedDriverIds());
    }

    /**
     * 调度可选的启用司机，已排除待发车和运输中的司机
     */
    @PreAuthorize("@ss.hasPermi('order:take')")
    @Operation(summary = "查询可派司机")
    @PostMapping("/availableDrivers")
    public AjaxResult availableDrivers(@RequestBody(required = false) TmsDriverQuery query) {
        startPage();
        return getDataTable(orderService.selectAvailableDrivers(query));
    }
}
