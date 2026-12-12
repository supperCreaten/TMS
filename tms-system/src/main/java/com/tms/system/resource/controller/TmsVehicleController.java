package com.tms.system.resource.controller;

import java.util.List;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.common.utils.poi.ExcelImportCommitResult;
import com.tms.common.utils.poi.ExcelUtil;
import com.tms.system.resource.domain.dto.TmsVehicleQuery;
import com.tms.system.resource.domain.dto.TmsVehicleSaveReq;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.domain.vo.TmsVehicleVo;
import com.tms.system.resource.service.ITmsDriverService;
import com.tms.system.resource.service.ITmsVehicleService;

/**
 * 车辆管理
 */
@RestController
@Tag(name = "车辆管理")
@RequestMapping("/vehicle")
public class TmsVehicleController extends BaseController {
    @Autowired
    private ITmsVehicleService vehicleService;

    @Autowired
    private ITmsDriverService driverService;

    /**
     * App 司机端：我的车辆列表
     *
     * @param query 车辆查询条件
     * @return 分页数据
     */
    @Operation(summary = "我的车辆列表")
    @PostMapping("/myList")
    public AjaxResult myList(@RequestBody(required = false) TmsVehicleQuery query) {
        TmsDriverVo driver = driverService.resolveCurrentDriver();
        if (driver == null || driver.getDriverId() == null) {
            return getDataTable(java.util.Collections.emptyList());
        }
        TmsVehicleQuery q = query == null ? new TmsVehicleQuery() : query;
        q.setDriverId(driver.getDriverId());
        startPage();
        return getDataTable(vehicleService.selectVehicleList(q));
    }

//    @PreAuthorize("@ss.hasPermi('resource:vehicle:list')")
    /**
     * 根据条件分页查询车辆列表
     *
     * @param query 车辆查询条件
     * @return 分页数据
     */
    @Operation(summary = "车辆分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) TmsVehicleQuery query) {
        TmsVehicleQuery q = query == null ? new TmsVehicleQuery() : query;
        startPage();
        List<TmsVehicleVo> list = vehicleService.selectVehicleList(q);
        return getDataTable(list);
    }

    /**
     * 新增车辆
     *
     * @param req 车辆保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:add')")
    @Log(title = "车辆管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增车辆")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsVehicleSaveReq req) {
        if (!vehicleService.checkPlateNoUnique(req)) {
            return error("新增车辆'" + req.getPlateNo() + "'失败，车牌号码已存在");
        }
        return toAjax(vehicleService.insertVehicle(req));
    }

    /**
     * 修改车辆
     *
     * @param req 车辆保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:edit')")
    @Log(title = "车辆管理", businessType = BusinessType.UPDATE, bizId = "#req.vehicleId")
    @Operation(summary = "修改车辆")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody TmsVehicleSaveReq req) {
        if (req.getVehicleId() == null) {
            return error("车辆ID不能为空");
        }
        if (!vehicleService.checkPlateNoUnique(req)) {
            return error("修改车辆'" + req.getPlateNo() + "'失败，车牌号码已存在");
        }
        return toAjax(vehicleService.updateVehicle(req));
    }

    /**
     * 根据车辆编号查询车辆详情
     *
     * @param id 车辆编号
     * @return 车辆详情信息
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:vehicle:detail')")
    @Operation(summary = "车辆详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@PathVariable("id") Long id) {
        return success(vehicleService.selectVehicleById(id));
    }

    /**
     * 批量删除车辆
     *
     * @param ids 车辆编号数组
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:delete')")
    @Log(title = "车辆管理", businessType = BusinessType.DELETE)
    @Operation(summary = "删除车辆")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Long[] ids) {
        return toAjax(vehicleService.deleteVehicleByIds(ids));
    }

    /**
     * 按查询条件导出车辆 Excel
     *
     * @param response HTTP 响应
     * @param query 车辆查询条件
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:export')")
    @Log(title = "车辆管理", businessType = BusinessType.EXPORT)
    @Operation(summary = "导出车辆")
    @PostMapping("/export")
    public void export(HttpServletResponse response, @RequestBody(required = false) TmsVehicleQuery query) {
        List<TmsVehicleVo> list = vehicleService.selectVehicleList(query);
        ExcelUtil<TmsVehicleVo> util = new ExcelUtil<>(TmsVehicleVo.class);
        util.exportExcel(response, list, "车辆数据");
    }

    /**
     * 下载车辆数据导入模板
     *
     * @param response HTTP 响应
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:import')")
    @Operation(summary = "导入模板")
    @PostMapping("/importTemplate")
    public void importTemplate(HttpServletResponse response) {
        ExcelUtil<TmsVehicleVo> util = new ExcelUtil<>(TmsVehicleVo.class);
        util.importTemplateExcel(response, "车辆数据");
    }

    /**
     * 从 Excel 导入车辆数据
     *
     * @param file 导入文件
     * @param partialCommit 是否部分提交（校验通过行仍入库）
     * @return 导入结果
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:import')")
    @Log(title = "车辆管理", businessType = BusinessType.IMPORT)
    @Operation(summary = "导入车辆")
    @PostMapping("/import")
    public AjaxResult importData(
            MultipartFile file,
            @RequestParam(value = "partialCommit", defaultValue = "false") boolean partialCommit) {
        ExcelImportCommitResult result = vehicleService.importVehicle(file, partialCommit, getUsername());
        return success(result);
    }
}