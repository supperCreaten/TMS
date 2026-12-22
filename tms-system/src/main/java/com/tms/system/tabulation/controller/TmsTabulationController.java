package com.tms.system.tabulation.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.poi.ExcelUtil;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.service.ITmsDriverService;
import com.tms.system.tabulation.domain.dto.TmsTabulationQuery;
import com.tms.system.tabulation.domain.dto.TmsTabulationSaveReq;
import com.tms.system.tabulation.domain.vo.TmsTabulationVo;
import com.tms.system.tabulation.service.ITmsTabulationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;

/**
 * 运单列表
 */
@RestController
@Tag(name = "运单列表")
@RequestMapping("/waybill/tabulation")
public class TmsTabulationController extends BaseController {
    @Autowired
    private ITmsTabulationService tabulationService;
    @Autowired
    private ITmsDriverService driverService;

    /**
     * 根据条件分页查询运单（后台管理）
     *
     * @param query 运单查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasPermi('waybill:tabulation:list','order:list')")
    @Operation(summary = "运单分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) TmsTabulationQuery query) {
        TmsTabulationQuery q = query == null ? new TmsTabulationQuery() : query;
        startPage();
        List<TmsTabulationVo> list = tabulationService.selectTabulationList(q);
        clearPage();
        Map<String, String> totalInfo = tabulationService.countFormWaybillStatus();
        Map<String, Object> extra = new HashMap<>();
        extra.put("totalInfo", totalInfo);
        return getDataTable(list, extra);
    }

    /**
     * App 司机端：按当前司机档案 driverId 查本人运单。
     */
    @Operation(summary = "我的运单分页列表")
    @PostMapping("/myPageQuery")
    public AjaxResult myPageQuery(@RequestBody(required = false) TmsTabulationQuery query) {
        TmsDriverVo driver = driverService.resolveCurrentDriver();
        if (driver == null || driver.getDriverId() == null) {
            return getDataTable(List.of());
        }
        TmsTabulationQuery q = query == null ? new TmsTabulationQuery() : query;
        q.setDriverId(driver.getDriverId());
        startPage();
        List<TmsTabulationVo> list = tabulationService.selectTabulationList(q);
        Map<String, String> totalInfo = tabulationService.countDriverWaybillStatus(driver.getDriverId());
        Map<String, Object> extra = new HashMap<>();
        extra.put("totalInfo", totalInfo);
        return getDataTable(list, extra);
    }

    /**
     * 新增运单
     *
     * @param req 运单保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('waybill:tabulation:create')")
    @Log(title = "运单列表", businessType = BusinessType.INSERT)
    @Operation(summary = "新增运单")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsTabulationSaveReq req) {
        return toAjax(tabulationService.insertTabulation(req));
    }

    /**
     * 修改运单
     *
     * @param req 运单保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('waybill:tabulation:edit')")
    @Log(title = "运单列表", businessType = BusinessType.UPDATE, bizId = "#req.waybillId")
    @Operation(summary = "修改运单")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody TmsTabulationSaveReq req) {
        if (req.getWaybillId() == null) {
            return error("运单ID不能为空");
        }
        return toAjax(tabulationService.updateTabulation(req));
    }

    /**
     * 根据运单编号查询运单详情（后台管理）
     *
     * @param id 运单编号
     * @return 运单详情信息
     */
    @PreAuthorize("@ss.hasPermi('waybill:tabulation:detail','order:detail','order:list')")
    @Operation(summary = "运单详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@PathVariable("id") Long id) {
        return success(tabulationService.selectTabulationById(id));
    }

    /**
     * App 司机端：查询本人运单详情（按 driverId 校验）
     */
    @Operation(summary = "我的运单详情")
    @PostMapping("/myQueryById/{id}")
    public AjaxResult myQueryById(@PathVariable("id") Long id) {
        TmsTabulationVo detail = tabulationService.selectTabulationById(id);
        if (detail == null) {
            return error("运单不存在");
        }
        TmsDriverVo driver = driverService.resolveCurrentDriver();
        if (driver == null || !Objects.equals(driver.getDriverId(), detail.getDriverId())) {
            return error("无权查看该运单");
        }
        return success(detail);
    }

    /**
     * App 司机端：确认发车（待发车 → 运输中）
     *
     * @param id 运单编号
     * @return 更新后的运单
     */
    @Log(title = "司机确认发车", businessType = BusinessType.UPDATE, bizId = "#id")
    @Operation(summary = "我的运单确认发车")
    @PostMapping("/myDepart/{id}")
    public AjaxResult myDepart(@PathVariable("id") Long id) {
        return success(tabulationService.departByDriver(id, SecurityUtils.getUserId()));
    }

    /**
     * App 司机端：确认送达（运输中 → 待客户确认）
     *
     * @param id 运单编号
     * @return 更新后的运单
     */
    @Log(title = "司机确认送达", businessType = BusinessType.UPDATE, bizId = "#id")
    @Operation(summary = "我的运单确认送达")
    @PostMapping("/myArrive/{id}")
    public AjaxResult myArrive(@PathVariable("id") Long id) {
        return success(tabulationService.arriveByDriver(id, SecurityUtils.getUserId()));
    }

    /**
     * 批量删除运单
     *
     * @param ids 运单编号数组
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('waybill:tabulation:delete')")
    @Log(title = "运单列表", businessType = BusinessType.DELETE)
    @Operation(summary = "删除运单")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Long[] ids) {
        return toAjax(tabulationService.deleteTabulationByIds(ids));
    }

    /**
     * 按查询条件导出运单 Excel
     *
     * @param response HTTP 响应
     * @param query 运单查询条件
     */
    @PreAuthorize("@ss.hasPermi('waybill:tabulation:export')")
    @Log(title = "运单列表", businessType = BusinessType.EXPORT)
    @Operation(summary = "导出运单")
    @PostMapping("/export")
    public void export(HttpServletResponse response, @RequestBody(required = false) TmsTabulationQuery query) {
        List<TmsTabulationVo> list = tabulationService.selectTabulationList(query);
        ExcelUtil<TmsTabulationVo> util = new ExcelUtil<>(TmsTabulationVo.class);
        util.exportExcel(response, list, "运单数据");
    }
}
